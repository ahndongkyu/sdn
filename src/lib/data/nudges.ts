import { createClient } from "@/lib/supabase/server";
import { findNudgeTargets, type NudgeTarget } from "@/lib/nudge";

const COOLDOWN_MS = 6 * 60 * 60 * 1000; // DB 함수 claim_attendance_nudge와 같은 간격

export type NudgeInfo = {
  targets: NudgeTarget[];
  /** 대상 중 앱 알림(푸시)을 켠 회원 수 */
  pushReachable: number;
  /** 마지막 수동 알림 시각 (없으면 null) */
  lastSentAt: string | null;
  /** 6시간 간격 제한으로 다시 보낼 수 있는 시각 (지금 보낼 수 있으면 null) */
  cooldownUntil: string | null;
  /** 0026 마이그레이션 미적용 */
  setupNeeded: boolean;
};

export async function getNudgeInfo(matchId: string): Promise<NudgeInfo> {
  const supabase = await createClient();
  const [{ targets }, lastRes] = await Promise.all([
    findNudgeTargets(supabase, matchId).catch(() => ({ targets: [] as NudgeTarget[], going: 0 })),
    supabase.from("attendance_nudges").select("created_at").eq("match_id", matchId).eq("kind", "manual").order("created_at", { ascending: false }).limit(1),
  ]);

  let pushReachable = 0;
  if (targets.length) {
    const { data: profiles } = await supabase.from("profiles").select("id, member_id").in("member_id", targets.map((t) => t.id));
    const memberOf = new Map((profiles ?? []).map((p) => [p.id as string, p.member_id as string]));
    if (memberOf.size) {
      const { data: subs } = await supabase.from("push_subscriptions").select("profile_id").in("profile_id", [...memberOf.keys()]);
      pushReachable = new Set((subs ?? []).map((s) => memberOf.get(s.profile_id as string))).size;
    }
  }

  const lastSentAt = (lastRes.data?.[0]?.created_at as string | undefined) ?? null;
  const until = lastSentAt ? new Date(lastSentAt).getTime() + COOLDOWN_MS : 0;
  return {
    targets,
    pushReachable,
    lastSentAt,
    cooldownUntil: until > Date.now() ? new Date(until).toISOString() : null,
    setupNeeded: Boolean(lastRes.error),
  };
}
