-- 권한 보강
-- 1) 운영진·관리자 회원에 카카오 계정을 연결하는 것은 관리자만 (가입 승인으로 남의 권한을 가져가는 우회 차단)
-- 2) 직책(title)은 관리자만 변경 (운영진·본인 직접 API 수정 차단)
-- 3) is_admin()이 회원 미연결 사용자에게 NULL 대신 false를 돌려주도록 보강
--
-- 적용 전 확인용: 카카오 계정이 아직 연결되지 않은 운영진·관리자 회원
--   select m.id, m.name, m.role from members m
--   where m.status = 'active' and m.role <> 'member'
--     and not exists (select 1 from profiles p where p.member_id = m.id);

-- 3) NULL 방지: `if not is_admin()` 검사가 NULL로 통과되지 않게 한다.
create or replace function is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(app_role() = 'admin', false);
$$;

-- 1) 가입 신청을 기존 활성 회원과 연결한다. 운영진·관리자 회원 연결은 관리자만.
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
  if v_role <> 'member' and not is_admin() then
    raise exception '운영진·관리자 회원에 계정을 연결하는 것은 관리자만 할 수 있습니다.';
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

-- 1) 승인 화면 밖의 직접 API 호출로도 같은 규칙을 강제한다.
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
  if v_role <> 'member' and not is_admin() then
    raise exception '운영진·관리자 회원에 계정을 연결하는 것은 관리자만 할 수 있습니다.';
  end if;
  return new;
end;
$$;

-- 2) 운영진은 일반 회원 정보만 관리하고, 관리자만 권한·상태·직책을 변경한다.
create or replace function protect_member_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not is_admin() and new.role <> 'member' then
      raise exception '관리자만 운영진 또는 관리자 권한을 부여할 수 있습니다.';
    end if;
    if not is_admin() then
      new.status := 'active';
      new.title := null;
    end if;
    return new;
  end if;

  if not is_admin() then
    new.role := old.role;
    new.status := old.status;
    new.title := old.title;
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
