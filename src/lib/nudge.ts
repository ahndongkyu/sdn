import type { SupabaseClient } from "@supabase/supabase-js";
import { formatDateKo } from "@/lib/format";

export type NudgeTarget = { id: string; name: string; status: "noResponse" | "undecided" };
type NudgeMatch = { opponent: string; type: string; match_date: string; match_time: string | null; place: string | null };

// 활성 회원 중 아직 참석·불참을 고르지 않은 사람. includeUndecided=false면 한 번도 응답하지 않은 사람만.
export async function findNudgeTargets(supabase: SupabaseClient, matchId: string, includeUndecided = true) {
  const [membersRes, rowsRes] = await Promise.all([
    supabase.from("members").select("id, name").eq("status", "active").order("name"),
    supabase.from("attendances").select("member_id, status").eq("match_id", matchId).not("member_id", "is", null),
  ]);
  if (membersRes.error || rowsRes.error) throw new Error("참석 명단을 불러오지 못했어요.");
  const statusOf = new Map((rowsRes.data ?? []).map((row) => [row.member_id as string, row.status as string]));
  const targets: NudgeTarget[] = [];
  let going = 0;
  for (const member of membersRes.data ?? []) {
    const status = statusOf.get(member.id as string);
    if (status === "going") going += 1;
    if (!status) targets.push({ id: member.id as string, name: member.name as string, status: "noResponse" });
    else if (status === "undecided" && includeUndecided) targets.push({ id: member.id as string, name: member.name as string, status: "undecided" });
  }
  return { targets, going };
}

// 투표 독려 알림 문구: 요일 + 상대 + 현재 참석 인원
export function nudgeMessage(match: NudgeMatch, going: number) {
  const d = formatDateKo(match.match_date);
  const label = match.type === "self" ? match.opponent : `vs ${match.opponent}`;
  const where = [`${d.short} (${d.weekday})`, match.match_time, match.place].filter(Boolean).join(" ");
  return {
    title: `${d.weekday}요일 ${label} 참석 투표 아직이에요`,
    body: `${where} · 현재 참석 ${going}명. 탭해서 바로 투표하세요.`,
  };
}
