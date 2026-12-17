// 권한: 관리자 > 운영자 > 운영진 > 회원
// 관리자: 모든 권한. 운영자·관리자 지정은 관리자만.
// 운영자: 운영진 추가·해제, 직책, 회원 비활성화 등 관리자 권한 대부분.
export type Role = "member" | "manager" | "operator" | "admin";

export const ROLE_LABEL: Record<Role, string> = {
  member: "회원",
  manager: "운영진",
  operator: "운영자",
  admin: "관리자",
};

/** 운영진 이상 (경기·참석·라인업·기록·가입 승인) */
export function isManagerRole(role: string | null | undefined): boolean {
  return role === "manager" || role === "operator" || role === "admin";
}

/** 운영자 이상 (운영진·직책·회원 비활성화) */
export function isOperatorRole(role: string | null | undefined): boolean {
  return role === "operator" || role === "admin";
}
