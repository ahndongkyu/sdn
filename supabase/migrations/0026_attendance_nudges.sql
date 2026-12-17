-- 참석 투표 독려 알림 기록
-- manual  : 운영진이 「미응답·미정에게 알림」 버튼으로 보낸 것 (경기당 6시간에 한 번)
-- auto_d2 : 경기 2일 전 저녁 자동 알림 (경기당 한 번)

create table if not exists attendance_nudges (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches(id) on delete cascade,
  kind text not null check (kind in ('manual', 'auto_d2')),
  sent_by uuid references members(id) on delete set null,
  target_count int not null default 0,
  created_at timestamptz not null default now()
);

create unique index if not exists attendance_nudges_auto_once
  on attendance_nudges (match_id, kind) where kind <> 'manual';
create index if not exists attendance_nudges_match_idx
  on attendance_nudges (match_id, created_at desc);

alter table attendance_nudges enable row level security;

-- 운영진만 발송 기록을 볼 수 있다. 직접 insert는 막고 아래 함수로만 기록한다.
drop policy if exists attendance_nudges_select on attendance_nudges;
create policy attendance_nudges_select on attendance_nudges for select to authenticated
  using (is_manager());

-- 수동 알림 발송권 확보: 경기 행을 잠가 동시에 눌러도 한 번만 통과시킨다.
create or replace function public.claim_attendance_nudge(p_match_id uuid, p_target_count int)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_match matches%rowtype;
  v_last timestamptz;
begin
  if not coalesce(is_manager(), false) then
    raise exception '운영진만 알림을 보낼 수 있어요.';
  end if;

  select * into v_match from matches where id = p_match_id for update;
  if not found then
    raise exception '경기를 찾을 수 없어요.';
  end if;
  if v_match.status = 'cancelled'
     or v_match.score_for is not null
     or v_match.match_date < (now() at time zone 'Asia/Seoul')::date then
    raise exception '지난 경기나 취소된 경기에는 알림을 보낼 수 없어요.';
  end if;

  select max(created_at) into v_last
    from attendance_nudges
   where match_id = p_match_id and kind = 'manual';
  if v_last is not null and v_last > now() - interval '6 hours' then
    raise exception '알림은 6시간에 한 번만 보낼 수 있어요. %부터 다시 보낼 수 있어요.',
      to_char((v_last + interval '6 hours') at time zone 'Asia/Seoul', 'MM/DD HH24:MI');
  end if;

  insert into attendance_nudges (match_id, kind, sent_by, target_count)
  values (p_match_id, 'manual', current_member_id(), greatest(p_target_count, 0));
  return now();
end;
$$;

revoke all on function public.claim_attendance_nudge(uuid, int) from public, anon;
grant execute on function public.claim_attendance_nudge(uuid, int) to authenticated;
