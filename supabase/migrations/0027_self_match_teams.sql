-- 자체전 A팀/B팀
-- * 자체전 점수: score_for = A팀, score_against = B팀
-- * goals.team: 자체전 골이 어느 팀 골인지 (정규 매치는 null)
-- * 팀 구성은 포메이션 layout(jsonb)의 "teams" 키에 저장한다 (DB 변경 없음)
begin;

alter table public.goals add column if not exists team text check (team in ('A', 'B'));

-- 기존 자체전 골은 "우리 팀 득점"(= score_for)으로 입력됐으므로 A팀으로 옮긴다.
update public.goals g set team = 'A'
  from public.matches m
 where m.id = g.match_id and m.type = 'self' and g.team is null;

create or replace function public.save_match_record(
  p_match_id uuid, p_score_for integer, p_score_against integer, p_revision integer, p_goals jsonb default null
) returns boolean language plpgsql security invoker set search_path = public as $$
declare v_match matches%rowtype; v_goal record; v_first boolean; v_self boolean;
begin
  if not coalesce(is_manager(),false) then raise exception '운영진만 경기 기록을 저장할 수 있어요.'; end if;
  if p_score_for is null or p_score_against is null or p_score_for<0 or p_score_against<0 then raise exception '스코어는 0 이상의 정수로 입력해주세요.'; end if;
  select * into v_match from matches where id=p_match_id for update;
  if not found then raise exception '경기를 찾을 수 없어요.'; end if;
  if v_match.status='cancelled' then raise exception '취소된 경기는 기록할 수 없어요.'; end if;
  if p_revision is distinct from v_match.result_revision then raise exception '다른 운영진이 기록을 변경했어요. 내 입력을 보관하고 최신 기록을 확인해주세요.'; end if;
  v_self := v_match.type = 'self';
  if p_goals is null then
    if v_self then
      if (select count(*) from goals where match_id=p_match_id and coalesce(team,'A')='A')>p_score_for
        or (select count(*) from goals where match_id=p_match_id and team='B')>p_score_against then
        raise exception '기존 득점 기록보다 점수가 작아요. 득점 기록을 정리하고 함께 저장해주세요.';
      end if;
    elsif (select count(*) from goals where match_id=p_match_id)>p_score_for then
      raise exception '기존 득점 기록보다 점수가 작아요. 득점 기록을 정리하고 함께 저장해주세요.';
    end if;
  else
    if jsonb_typeof(p_goals)<>'array' then raise exception '득점 기록 형식이 올바르지 않아요.'; end if;
    if v_self then
      if exists(select 1 from jsonb_to_recordset(p_goals) as g(team text) where g.team is null or g.team not in ('A','B')) then raise exception '자체전 득점은 A팀·B팀을 지정해주세요.'; end if;
      if (select count(*) from jsonb_to_recordset(p_goals) as g(team text) where g.team='A')>p_score_for then raise exception 'A팀 득점 기록이 A팀 점수보다 많아요.'; end if;
      if (select count(*) from jsonb_to_recordset(p_goals) as g(team text) where g.team='B')>p_score_against then raise exception 'B팀 득점 기록이 B팀 점수보다 많아요.'; end if;
    else
      if exists(select 1 from jsonb_to_recordset(p_goals) as g(team text) where g.team is not null) then raise exception '정규 매치 득점에는 팀을 지정하지 않아요.'; end if;
      if jsonb_array_length(p_goals)>p_score_for then raise exception '득점 기록이 팀 점수보다 많아요.'; end if;
    end if;
    if (select count(*)<>count(distinct g.id) from jsonb_to_recordset(p_goals) as g(id uuid) where g.id is not null) then raise exception '중복된 득점 기록이 있어요.'; end if;
    for v_goal in select * from jsonb_to_recordset(p_goals)
      as g(id uuid,scorer_id uuid,assist_id uuid,scorer_guest_id uuid,assist_guest_id uuid,is_own_goal boolean,assist_pending boolean)
    loop
      if v_goal.id is not null and not exists(select 1 from goals where id=v_goal.id and match_id=p_match_id) then raise exception '기존 득점 기록이 변경됐어요. 최신 기록을 확인해주세요.'; end if;
      if num_nonnulls(v_goal.scorer_id,v_goal.scorer_guest_id)>1 or num_nonnulls(v_goal.assist_id,v_goal.assist_guest_id)>1 then raise exception '득점자와 도움은 각각 한 명만 지정해주세요.'; end if;
      if coalesce(v_goal.is_own_goal,false) then
        if num_nonnulls(v_goal.scorer_id,v_goal.assist_id,v_goal.scorer_guest_id,v_goal.assist_guest_id)>0 or coalesce(v_goal.assist_pending,false) then raise exception '상대 자책골에는 득점자와 도움을 지정할 수 없어요.'; end if;
      else
        if v_goal.scorer_id is null and v_goal.scorer_guest_id is null and not exists(select 1 from goals where id=v_goal.id and match_id=p_match_id and scorer_id is null and scorer_guest_id is null and not is_own_goal) then raise exception '득점자를 선택해주세요.'; end if;
        if v_goal.scorer_id=v_goal.assist_id or v_goal.scorer_guest_id=v_goal.assist_guest_id then raise exception '득점자와 도움은 같을 수 없어요.'; end if;
        if num_nonnulls(v_goal.assist_id,v_goal.assist_guest_id)>0 and coalesce(v_goal.assist_pending,false) then raise exception '도움 확인 상태를 다시 선택해주세요.'; end if;
        if exists(select 1 from unnest(array[v_goal.scorer_guest_id,v_goal.assist_guest_id]) as player(id) where player.id is not null and not exists(select 1 from guests where id=player.id and match_id=p_match_id)) then raise exception '이번 경기 용병만 기록할 수 있어요.'; end if;
        if not exists(select 1 from goals where id=v_goal.id and match_id=p_match_id
          and scorer_id is not distinct from v_goal.scorer_id and assist_id is not distinct from v_goal.assist_id
          and scorer_guest_id is not distinct from v_goal.scorer_guest_id and assist_guest_id is not distinct from v_goal.assist_guest_id)
        and exists(select 1 from unnest(array[v_goal.scorer_id,v_goal.assist_id]) as player(id) where player.id is not null and not exists(select 1 from attendances where match_id=p_match_id and member_id=player.id and status='going')) then raise exception '참석자로 등록된 회원만 득점·도움을 기록할 수 있어요.'; end if;
      end if;
    end loop;
    delete from goals where match_id=p_match_id and id not in(select g.id from jsonb_to_recordset(p_goals) as g(id uuid) where g.id is not null);
    insert into goals(id,match_id,scorer_id,assist_id,scorer_guest_id,assist_guest_id,is_own_goal,assist_pending,team)
    select coalesce(g.id,gen_random_uuid()),p_match_id,g.scorer_id,g.assist_id,g.scorer_guest_id,g.assist_guest_id,coalesce(g.is_own_goal,false),coalesce(g.assist_pending,false),g.team
      from jsonb_to_recordset(p_goals) as g(id uuid,scorer_id uuid,assist_id uuid,scorer_guest_id uuid,assist_guest_id uuid,is_own_goal boolean,assist_pending boolean,team text)
    on conflict(id) do update set scorer_id=excluded.scorer_id,assist_id=excluded.assist_id,scorer_guest_id=excluded.scorer_guest_id,assist_guest_id=excluded.assist_guest_id,is_own_goal=excluded.is_own_goal,assist_pending=excluded.assist_pending,team=excluded.team;
  end if;
  v_first := v_match.score_for is null and v_match.score_against is null;
  update matches set score_for=p_score_for,score_against=p_score_against,status='past',result_revision=result_revision+1 where id=p_match_id;
  return v_first;
end;
$$;

commit;
