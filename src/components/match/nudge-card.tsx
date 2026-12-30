"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell, Check, ChevronDown } from "lucide-react";
import { nudgeUnanswered } from "@/lib/actions/nudges";
import type { NudgeInfo } from "@/lib/data/nudges";
import type { AttendanceSummary } from "@/lib/data/matches";
import { toast } from "@/lib/toast";

const timeKo = (iso: string) =>
  new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" });

// 운영진 참석 관리 상단: 응답 현황 + 미응답·미정 회원에게 참석 투표 알림
export function NudgeCard({ matchId, info, summary }: { matchId: string; info: NudgeInfo; summary: AttendanceSummary }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const count = info.targets.length;
  const blocked = pending || count === 0 || Boolean(info.cooldownUntil) || info.setupNeeded;

  function send() {
    if (blocked || !window.confirm(`미응답·미정 ${count}명에게 참석 투표 알림을 보낼까요?`)) return;
    start(async () => {
      const result = await nudgeUnanswered(matchId);
      toast(result.message);
      router.refresh();
    });
  }

  const segs: { label: string; value: number; warn?: boolean }[] = [
    { label: "참석", value: summary.going },
    { label: "미정", value: summary.undecided },
    { label: "불참", value: summary.notGoing },
    { label: "미응답", value: summary.noResponse, warn: summary.noResponse > 0 },
  ];

  return (
    <section className="rounded-2xl border border-line bg-card px-4 py-3 soft-card" aria-labelledby="nudge-title">
      <div className="flex items-center justify-between">
        <h2 id="nudge-title" className="text-title-3 font-bold text-fg">응답 현황</h2>
        <span className="text-caption text-muted">회원 투표 기준</span>
      </div>
      <div className="mt-3 grid grid-cols-4 text-center">
        {segs.map((s) => (
          <div key={s.label}>
            <div className={`text-title-2 font-extrabold tabular-nums ${s.warn ? "text-danger" : "text-fg"}`}>{s.value}</div>
            <div className="text-caption text-muted">{s.label}</div>
          </div>
        ))}
      </div>

      {count > 0 ? (
        <>
          <details className="group mt-2 border-t border-divider">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-body-sm text-muted">
              <span>아직 정하지 않은 {count}명</span>
              <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <ul className="mt-2 flex flex-wrap gap-1" aria-label="아직 정하지 않은 회원">
              {info.targets.map((t) => (
                <li key={t.id} className="rounded-full bg-sunken px-2 py-1 text-caption text-copy">
                  {t.name}{t.status === "undecided" && <span className="text-muted"> · 미정</span>}
                </li>
              ))}
            </ul>
          </details>
          <button
            type="button"
            onClick={send}
            disabled={blocked}
            className="mt-1 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-tint px-4 text-body-sm font-bold text-accent-strong disabled:bg-sunken disabled:text-muted"
          >
            <Bell size={16} aria-hidden /> {pending ? "보내는 중…" : `${count}명에게 투표 알림 보내기`}
          </button>
          <p className="mt-2 break-keep text-center text-caption text-muted">
            {info.setupNeeded
              ? "DB 업데이트(0026) 적용 후 사용할 수 있어요."
              : info.cooldownUntil
                ? `${timeKo(info.lastSentAt!)}에 보냈어요 · ${timeKo(info.cooldownUntil)}부터 다시 보낼 수 있어요`
                : `앱 알림을 켠 ${info.pushReachable}명은 푸시로, 전원 알림함에 표시돼요`}
          </p>
        </>
      ) : (
        <p className="mt-3 flex items-center gap-1 border-t border-divider pt-3 text-body-sm text-muted"><Check size={15} aria-hidden /> 모든 회원이 참석 여부를 정했어요.</p>
      )}
    </section>
  );
}
