import { runReminder } from "@/lib/reminders";

// 경기 2일 전 저녁 8시(KST): 한 번도 응답하지 않은 회원에게 참석 투표 알림
export async function GET(request: Request) {
  return runReminder(request, "d2");
}
