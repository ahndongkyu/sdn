import "server-only";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendToSubscriptions } from "@/lib/push";
import { recordNotificationEvent } from "@/lib/notification-events";
import { findNudgeTargets, nudgeMessage } from "@/lib/nudge";

type Sub = { id: string; profile_id: string; endpoint: string; p256dh: string; auth: string };

function kstDate(daysAhead: number) {
  const kst = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Seoul" }));
  kst.setDate(kst.getDate() + daysAhead);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${kst.getFullYear()}-${pad(kst.getMonth() + 1)}-${pad(kst.getDate())}`;
}

// 경기 참석 투표 리마인드 (Vercel Cron, Authorization: Bearer CRON_SECRET)
// d1: 경기 전날 오전 — 미응답 + 미정 회원
// d2: 경기 2일 전 저녁 — 한 번도 응답하지 않은 회원
export async function runReminder(request: Request, kind: "d1" | "d2") {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new NextResponse("unauthorized", { status: 401 });
  }
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "service key not configured" }, { status: 503 });

  const date = kstDate(kind === "d1" ? 1 : 2);
  const { data: matches } = await admin
    .from("matches")
    .select("id, opponent, match_date, match_time, place, type")
    .eq("match_date", date)
    .neq("status", "cancelled")
    .is("score_for", null);
  if (!matches || matches.length === 0) return NextResponse.json({ kind, date, matches: 0, sent: 0 });

  // 회원 id → 그 회원의 푸시 구독들
  const { data: profiles } = await admin.from("profiles").select("id, member_id").not("member_id", "is", null);
  const memberOfProfile = new Map((profiles ?? []).map((p) => [p.id as string, p.member_id as string]));
  const { data: subs } = memberOfProfile.size
    ? await admin.from("push_subscriptions").select("id, profile_id, endpoint, p256dh, auth").in("profile_id", [...memberOfProfile.keys()])
    : { data: [] as Sub[] };
  const subsOfMember = new Map<string, Sub[]>();
  for (const sub of (subs ?? []) as Sub[]) {
    const memberId = memberOfProfile.get(sub.profile_id);
    if (memberId) subsOfMember.set(memberId, [...(subsOfMember.get(memberId) ?? []), sub]);
  }

  let sent = 0;
  for (const m of matches) {
    const { targets, going } = await findNudgeTargets(admin, m.id, kind === "d1");
    // 경기당 한 번만 보낸다 (재실행돼도 중복 발송하지 않음).
    const { error: lockError } = kind === "d1"
      ? await admin.from("reminder_deliveries").insert({ match_id: m.id, reminder_date: date })
      : await admin.from("attendance_nudges").insert({ match_id: m.id, kind: "auto_d2", target_count: targets.length });
    if (lockError?.code === "23505") continue;
    if (lockError) return NextResponse.json({ error: "reminder delivery lock failed", detail: lockError.code }, { status: 500 });
    if (targets.length === 0) continue;

    const memberIds = targets.map((t) => t.id);
    const message = kind === "d1"
      ? { title: "내일 경기 · 참석 투표", body: `${m.type === "self" ? m.opponent : `vs ${m.opponent}`}${m.match_time ? ` · ${m.match_time}` : ""} · 아직 참석 여부를 정하지 않았어요` }
      : nudgeMessage(m, going);
    const url = `/matches/${m.id}/attend`;
    await recordNotificationEvent(admin, { kind: "reminder", referenceId: m.id, ...message, url, audience: "members", memberIds });
    const targetSubs = memberIds.flatMap((id) => subsOfMember.get(id) ?? []);
    const expired = await sendToSubscriptions(targetSubs, { ...message, url });
    if (expired.length) await admin.from("push_subscriptions").delete().in("endpoint", expired);
    sent += targetSubs.length - expired.length;
  }

  revalidatePath("/notifications");
  revalidatePath("/");
  return NextResponse.json({ kind, date, matches: matches.length, sent });
}
