import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isManagerRole, isOperatorRole } from "@/lib/roles";

// cache(): 한 요청(레이아웃+페이지 등) 안에서 중복 호출돼도 실제 조회는 1회만
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

// 로그인 사용자의 profile + 연결된 member(로스터). member_id가 없으면 승인 대기.
export const getMyProfile = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("id, email, kakao_nickname, claimed_name, claimed_position1, claimed_position2, claimed_num_red, claimed_num_blue, signup_rejected_at, member_id, members(*)")
    .eq("id", user.id)
    .maybeSingle();

  return data;
});

// 활성 회원의 권한 (비활성·미연결이면 null)
export const getMyRole = cache(async () => {
  const profile = await getMyProfile();
  const member = profile?.members as { role?: string; status?: string } | null;
  return member?.status === "active" ? (member.role ?? null) : null;
});

// 운영진 이상 (manager/operator/admin)
export const isManager = cache(async () => isManagerRole(await getMyRole()));

// 운영자 이상 (operator/admin)
export const isOperator = cache(async () => isOperatorRole(await getMyRole()));

// 관리자(admin)
export const isAdmin = cache(async () => (await getMyRole()) === "admin");
