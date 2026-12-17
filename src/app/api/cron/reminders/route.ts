import { runReminder } from "@/lib/reminders";

// 경기 전날 오전 9시(KST): 미응답·미정 회원에게 참석 투표 알림
export async function GET(request: Request) {
  return runReminder(request, "d1");
}
