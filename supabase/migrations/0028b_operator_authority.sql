-- 권한에 「운영자」 추가 (2/2) — 0028a 실행 후 실행
--
-- 관리자: 모든 권한. 운영자·관리자 지정·해제와 그 계정의 권한·상태 변경은 관리자만.
-- 운영자: 관리자 권한 중 위 두 가지를 뺀 전부 (운영진 추가·해제, 직책, 회원 비활성화, 운영진 계정 연결 등).
-- 운영진: 지금과 같음.
--
-- 적용 후 운영자 지정 (예시):
--   update members set role = 'operator' where name = '권태혁' and status = 'active';

begin;

-- 관리자 또는 운영자
create or replace function is_operator()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(app_role() in ('operator', 'admin'), false);
$$;

-- 운영진 이상
create or replace function is_manager()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(app_role() in ('manager', 'operator', 'admin'), false);
$$;

-- 운영진 알림 대상에 운영자 포함
create or replace function manager_push_subs()
returns table (endpoint text, p256dh text, auth text)
language sql
security definer
set search_path = public
as $$
  select ps.endpoint, ps.p256dh, ps.auth
  from push_subscriptions ps
  join profiles p on p.id = ps.profile_id
  join members m on m.id = p.member_id
  where m.role in ('manager', 'operator', 'admin')
    and m.status = 'active';
$$;

-- 직책 목록 편집: 관리자·운영자
drop policy if exists manager_titles_write on manager_titles;
create policy manager_titles_write on manager_titles for all to authenticated
  using (is_operator()) with check (is_operator());

-- 가입 신청 연결: 운영진 회원은 운영자 이상, 운영자·관리자 회원은 관리자만
create or replace function public.link_pending_profile(
  p_profile_id uuid,
  p_member_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile profiles%rowtype;
  v_role member_role;
begin
  if not is_manager() then
    raise exception '운영진만 가입을 승인할 수 있습니다.';
  end if;

  select * into v_profile
  from profiles
  where id = p_profile_id
  for update;

  if not found then
    raise exception '가입 신청 정보를 찾을 수 없습니다.';
  end if;
  if v_profile.member_id is not null then
    raise exception '이미 회원 계정과 연결된 가입 신청입니다.';
  end if;
  if v_profile.signup_rejected_at is not null then
    raise exception '거절된 가입 신청입니다. 신청자가 정보를 다시 제출해야 합니다.';
  end if;

  select role into v_role from members where id = p_member_id and status = 'active';
  if not found then
    raise exception '연결할 수 없는 회원입니다.';
  end if;
  if v_role in ('operator', 'admin') and not is_admin() then
    raise exception '운영자·관리자 회원에 계정을 연결하는 것은 관리자만 할 수 있습니다.';
  end if;
  if v_role = 'manager' and not is_operator() then
    raise exception '운영진 회원에 계정을 연결하는 것은 운영자 이상만 할 수 있습니다.';
  end if;
  if exists (select 1 from profiles where member_id = p_member_id) then
    raise exception '선택한 회원은 이미 다른 카카오 계정과 연결돼 있습니다.';
  end if;

  update profiles
  set member_id = p_member_id
  where id = p_profile_id;
end;
$$;

grant execute on function public.link_pending_profile(uuid, uuid) to authenticated;

create or replace function protect_profile_member_link()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_role member_role;
begin
  if new.member_id is not distinct from old.member_id then
    return new;
  end if;
  if not is_manager() then
    raise exception '운영진만 회원 계정을 연결할 수 있습니다.';
  end if;
  if old.member_id is not null then
    raise exception '이미 연결된 계정은 이 화면에서 변경할 수 없습니다.';
  end if;
  if old.signup_rejected_at is not null then
    raise exception '거절된 가입 신청은 다시 제출된 뒤에 연결할 수 있습니다.';
  end if;
  select role into v_role from members where id = new.member_id and status = 'active';
  if not found then
    raise exception '활성 회원에게만 계정을 연결할 수 있습니다.';
  end if;
  if v_role in ('operator', 'admin') and not is_admin() then
    raise exception '운영자·관리자 회원에 계정을 연결하는 것은 관리자만 할 수 있습니다.';
  end if;
  if v_role = 'manager' and not is_operator() then
    raise exception '운영진 회원에 계정을 연결하는 것은 운영자 이상만 할 수 있습니다.';
  end if;
  return new;
end;
$$;

-- 권한·상태·직책 보호
create or replace function protect_member_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not is_operator() and new.role <> 'member' then
      raise exception '운영자 이상만 운영진 권한을 부여할 수 있습니다.';
    end if;
    if not is_admin() and new.role in ('operator', 'admin') then
      raise exception '운영자·관리자 지정은 관리자만 할 수 있습니다.';
    end if;
    if not is_operator() then
      new.status := 'active';
      new.title := null;
    end if;
    return new;
  end if;

  -- 회원·운영진: 권한·상태·직책은 그대로 둔다 (본인 정보 수정 등)
  if not is_operator() then
    new.role := old.role;
    new.status := old.status;
    new.title := old.title;
  -- 운영자: 회원·운영진만 다룬다
  elsif not is_admin() then
    if new.role in ('operator', 'admin') and old.role not in ('operator', 'admin') then
      raise exception '운영자·관리자 지정은 관리자만 할 수 있습니다.';
    end if;
    if old.role in ('operator', 'admin')
       and (new.role <> old.role or new.status <> old.status) then
      raise exception '운영자·관리자 계정의 권한과 상태는 관리자만 바꿀 수 있습니다.';
    end if;
    if old.role = 'admin' and new.title is distinct from old.title then
      raise exception '관리자 계정의 직책은 관리자만 바꿀 수 있습니다.';
    end if;
  end if;

  if old.role = 'admin'
     and old.status = 'active'
     and (new.role <> 'admin' or new.status <> 'active')
     and not exists (
       select 1 from members
       where id <> old.id and role = 'admin' and status = 'active'
     ) then
    raise exception '활성 관리자 계정은 최소 1명 필요합니다.';
  end if;
  return new;
end;
$$;

-- 회원 삭제: 운영자 이상, 운영자·관리자 계정은 관리자만
create or replace function public.prevent_member_hard_delete()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not is_operator() then raise exception '운영자 이상만 회원을 삭제할 수 있습니다.'; end if;
  if old.role in ('operator', 'admin') and not is_admin() then raise exception '운영자·관리자 계정은 관리자만 삭제할 수 있습니다.'; end if;
  if old.role='admin' and old.status='active' and not exists(select 1 from members where id<>old.id and role='admin' and status='active') then raise exception '마지막 활성 관리자 계정은 삭제할 수 없습니다.'; end if;
  if exists(select 1 from profiles where member_id=old.id)
    or exists(select 1 from attendances where member_id=old.id)
    or exists(select 1 from goals where scorer_id=old.id or assist_id=old.id)
    or exists(select 1 from notices where author_id=old.id)
    or exists(select 1 from match_comments where author_id=old.id)
    or exists(select 1 from comments where author_id=old.id)
    or exists(select 1 from attend_comments where author_id=old.id)
    or exists(select 1 from comment_likes where member_id=old.id)
    or exists(select 1 from notice_views where member_id=old.id) then raise exception '기록 또는 카카오 계정이 있는 회원은 삭제할 수 없습니다. 회원 비활성화를 사용하세요.'; end if;
  return old;
end;
$$;

-- 회원 등록: 운영자는 회원·운영진까지, 관리자는 전부
create or replace function public.create_member_with_numbers(
  p_name text,
  p_position1 position_code,
  p_position2 text,
  p_role text,
  p_numbers jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member_id uuid;
  v_role member_role := 'member';
begin
  if not is_manager() then
    raise exception '운영진만 회원을 등록할 수 있습니다.';
  end if;
  if nullif(btrim(p_name), '') is null then
    raise exception '회원 이름을 입력해주세요.';
  end if;
  if exists (
    select 1 from members
    where status = 'active'
      and lower(btrim(name)) = lower(btrim(p_name))
  ) then
    raise exception '같은 이름의 활성 회원이 이미 있습니다.';
  end if;

  if is_admin() and p_role in ('member', 'manager', 'operator', 'admin') then
    v_role := p_role::member_role;
  elsif is_operator() and p_role in ('member', 'manager') then
    v_role := p_role::member_role;
  end if;

  insert into members (name, position1, position2, role)
  values (btrim(p_name), p_position1, nullif(btrim(coalesce(p_position2, '')), ''), v_role)
  returning id into v_member_id;

  insert into member_numbers (member_id, uniform, number)
  select v_member_id, value->>'uniform', (value->>'number')::int
  from jsonb_array_elements(coalesce(p_numbers, '[]'::jsonb)) value
  where nullif(value->>'uniform', '') is not null
    and coalesce(value->>'number', '') ~ '^[0-9]+$';

  return v_member_id;
end;
$$;

-- 회원 수정: 운영자는 회원·운영진 사이에서만 권한을 바꾼다
create or replace function public.update_member_with_numbers(
  p_member_id uuid,
  p_name text,
  p_position1 position_code,
  p_position2 text,
  p_role text,
  p_numbers jsonb default '[]'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old member_role;
  v_role member_role;
begin
  if not (is_manager() or current_member_id() = p_member_id) then
    raise exception '회원 정보를 수정할 권한이 없습니다.';
  end if;
  if nullif(btrim(p_name), '') is null then
    raise exception '회원 이름을 입력해주세요.';
  end if;
  select role into v_old from members where id = p_member_id;
  if not found then
    raise exception '회원 정보를 찾을 수 없습니다.';
  end if;
  if exists (
    select 1 from members
    where id <> p_member_id
      and status = 'active'
      and lower(btrim(name)) = lower(btrim(p_name))
  ) then
    raise exception '같은 이름의 활성 회원이 이미 있습니다.';
  end if;

  v_role := v_old;
  if is_admin() and p_role in ('member', 'manager', 'operator', 'admin') then
    v_role := p_role::member_role;
  elsif is_operator() and v_old in ('member', 'manager') and p_role in ('member', 'manager') then
    v_role := p_role::member_role;
  end if;

  update members
  set name = btrim(p_name), position1 = p_position1,
      position2 = nullif(btrim(coalesce(p_position2, '')), ''), role = v_role
  where id = p_member_id;

  delete from member_numbers where member_id = p_member_id;
  insert into member_numbers (member_id, uniform, number)
  select p_member_id, value->>'uniform', (value->>'number')::int
  from jsonb_array_elements(coalesce(p_numbers, '[]'::jsonb)) value
  where nullif(value->>'uniform', '') is not null
    and coalesce(value->>'number', '') ~ '^[0-9]+$';
end;
$$;

commit;
