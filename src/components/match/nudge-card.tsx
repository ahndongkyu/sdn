"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell, Check } from "lucide-react";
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
    { label: "불참", value: summary.notGoing },
    { label: "미정", value: summary.undecided, warn: summary.undecided > 0 },
    { label: "미응답", value: summary.noResponse, warn: summary.noResponse > 0 },
  ];

  return (
    <section className="rounded-2xl border border-line bg-card p-4 soft-card" aria-labelledby="nudge-title">
      <div className="flex items-center justify-between">
        <h2 id="nudge-title" className="text-[13px] font-bold text-muted">응답 현황</h2>
        <span className="text-xs text-subtle">저장된 투표 기준</span>
      </div>
      <div className="mt-2.5 grid grid-cols-4 gap-1.5">
        {segs.map((s) => (
          <div key={s.label} className="rounded-xl bg-sunken py-2 text-center text-[11px] text-muted">
            {s.label}
            <b className={`mt-0.5 block text-[17px] tabular-nums ${s.warn ? "text-danger" : "text-fg"}`}>{s.value}</b>
          </div>
        ))}
      </div>

      {count > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="아직 정하지 않은 회원">
          {info.targets.map((t) => (
            <li key={t.id} className={`rounded-full border border-line px-2.5 py-1 text-xs ${t.status === "undecided" ? "text-muted" : "text-fg"}`}>
              {t.name}{t.status === "undecided" && " · 미정"}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 flex items-center gap-1 text-sm text-muted"><Check size={15} aria-hidden /> 모든 회원이 참석 여부를 정했어요.</p>
      )}

      {count > 0 && (
        <>
          <button
            type="button"
            onClick={send}
            disabled={blocked}
            className="mt-3 flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-bold text-white disabled:bg-sunken disabled:text-subtle"
          >
            <Bell size={16} aria-hidden /> {pending ? "보내는 중…" : `미응답·미정 ${count}명에게 알림 보내기`}
          </button>
          <p className="mt-2 text-center text-xs text-muted">
            {info.setupNeeded
              ? "DB 업데이트(0026) 적용 후 사용할 수 있어요."
              : info.cooldownUntil
                ? `${timeKo(info.lastSentAt!)}에 보냈어요 · ${timeKo(info.cooldownUntil)}부터 다시 보낼 수 있어요`
                : `앱 알림을 켠 ${info.pushReachable}명은 푸시로, 전원 알림함에 표시돼요`}
          </p>
        </>
      )}
    </section>
  );
}
