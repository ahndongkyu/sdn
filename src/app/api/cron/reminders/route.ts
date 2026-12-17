import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendToSubscriptions } from "@/lib/push";
import { recordNotificationEvent } from "@/lib/notification-events";

// D-1 경기 리마인드 (미응답·미정 회원에게만). Vercel Cron이 매일 호출 (Authorization: Bearer CRON_SECRET).
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return new NextResponse("unauthorized", { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "service key not configured" }, { status: 503 });

  // 내일 날짜 (KST)
  const kstNow = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Seoul" }));
  kstNow.setDate(kstNow.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  const tomorrow = `${kstNow.getFullYear()}-${pad(kstNow.getMonth() + 1)}-${pad(kstNow.getDate())}`;

  const { data: matches } = await admin
    .from("matches")
    .select("id, opponent, match_time, type")
    .eq("match_date", tomorrow)
    .neq("status", "cancelled");

  if (!matches || matches.length === 0) return NextResponse.json({ tomorrow, matches: 0, sent: 0 });

  const { data: profiles } = await admin
    .from("profiles")
    .select("id, member_id, members(status)")
    .not("member_id", "is", null);
  // 활성 회원의 member_id → 프로필 id
  const profileOf = new Map<string, string>();
  for (const profile of profiles ?? []) {
    const member = Array.isArray(profile.members) ? profile.members[0] : profile.members;
    if (member?.status === "active") profileOf.set(profile.member_id as string, profile.id as string);
  }
  const { data: subs } = profileOf.size
    ? await admin.from("push_subscriptions").select("id, profile_id, endpoint, p256dh, auth").in("profile_id", [...profileOf.values()])
    : { data: [] as { id: string; profile_id: string; endpoint: string; p256dh: string; auth: string }[] };
  const allSubs = (subs ?? []) as { id: string; profile_id: string; endpoint: string; p256dh: string; auth: string }[];

  let sent = 0;
  for (const m of matches) {
    const { error: deliveryError } = await admin
      .from("reminder_deliveries")
      .insert({ match_id: m.id, reminder_date: tomorrow });
    // 이미 발송한 리마인드는 재실행해도 다시 보내지 않는다.
    if (deliveryError?.code === "23505") continue;
    if (deliveryError) {
      return NextResponse.json({ error: "reminder delivery lock failed" }, { status: 500 });
    }

    // 참석·불참을 이미 고른 회원은 빼고, 미응답·미정인 활성 회원에게만 보낸다.
    const { data: answered } = await admin
      .from("attendances")
      .select("member_id")
      .eq("match_id", m.id)
      .in("status", ["going", "notGoing"]);
    const answeredIds = new Set((answered ?? []).map((row) => row.member_id as string));
    const targetIds = [...profileOf.keys()].filter((memberId) => !answeredIds.has(memberId));
    if (targetIds.length === 0) continue;
    const targetProfiles = new Set(targetIds.map((memberId) => profileOf.get(memberId)));

    const label = m.type === "self" ? m.opponent : `vs ${m.opponent}`;
    const body = `${label}${m.match_time ? ` · ${m.match_time}` : ""} · 아직 참석 여부를 정하지 않았어요`;
    await recordNotificationEvent(admin, {
      kind: "reminder",
      referenceId: m.id,
      title: "내일 경기",
      body,
      url: `/matches/${m.id}/attend`,
      audience: "members",
      memberIds: targetIds,
    });
    const targets = allSubs.filter((sub) => targetProfiles.has(sub.profile_id));
    const expired = await sendToSubscriptions(targets, {
      title: "내일 경기 · 참석 투표",
      body,
      url: `/matches/${m.id}/attend`,
    });
    if (expired.length) await admin.from("push_subscriptions").delete().in("endpoint", expired);
    sent += targets.length - expired.length;
  }

  revalidatePath("/notifications");
  revalidatePath("/");

  return NextResponse.json({ tomorrow, matches: matches.length, sent });
}
