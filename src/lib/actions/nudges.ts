"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isManager } from "@/lib/data/auth";
import { sendPushToMembers } from "@/lib/push";
import { recordNotificationEvent } from "@/lib/notification-events";
import { findNudgeTargets, nudgeMessage } from "@/lib/nudge";

type NudgeResult = { ok: true; message: string } | { ok: false; message: string };

// 운영진: 미응답·미정 회원에게 참석 투표 알림 (경기당 6시간에 한 번, DB 함수가 강제)
export async function nudgeUnanswered(matchId: string): Promise<NudgeResult> {
  if (!(await isManager())) return { ok: false, message: "운영진만 알림을 보낼 수 있어요." };
  const supabase = await createClient();
  const { data: match } = await supabase
    .from("matches")
    .select("opponent, type, match_date, match_time, place")
    .eq("id", matchId)
    .maybeSingle();
  if (!match) return { ok: false, message: "경기를 찾을 수 없어요." };

  let found;
  try {
    found = await findNudgeTargets(supabase, matchId);
  } catch {
    return { ok: false, message: "참석 명단을 불러오지 못했어요. 다시 시도해주세요." };
  }
  const { targets, going } = found;
  if (targets.length === 0) return { ok: false, message: "모든 회원이 이미 응답했어요." };

  const { error } = await supabase.rpc("claim_attendance_nudge", { p_match_id: matchId, p_target_count: targets.length });
  if (error) {
    if (error.code === "P0001") return { ok: false, message: error.message };
    if (error.code === "PGRST202" || error.code === "42883") return { ok: false, message: "DB 업데이트(0026)가 아직 적용되지 않았어요." };
    return { ok: false, message: "알림을 보내지 못했어요. 다시 시도해주세요." };
  }

  const memberIds = targets.map((t) => t.id);
  const message = nudgeMessage(match, going);
  const url = `/matches/${matchId}/attend`;
  await recordNotificationEvent(supabase, { kind: "reminder", referenceId: matchId, ...message, url, audience: "members", memberIds });
  let reached = 0;
  try {
    reached = await sendPushToMembers(memberIds, { ...message, url });
  } catch {
    /* 푸시 실패해도 알림함에는 남는다 */
  }

  revalidatePath(`/admin/matches/${matchId}/attendance`);
  revalidatePath("/notifications");
  return { ok: true, message: `${targets.length}명에게 알림을 보냈어요 (푸시 ${reached}명)` };
}
