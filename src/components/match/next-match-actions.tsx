"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shirt, Lock, ChevronRight, Check } from "lucide-react";
import { setAttendance } from "@/lib/actions/matches";
import type { AttendanceSummary, AttendStatus } from "@/lib/data/matches";
import { toast } from "@/lib/toast";

const OPTS: { v: AttendStatus; label: string; bg: string }[] = [
  { v: "going", label: "참석", bg: "var(--vote-going)" },
  { v: "undecided", label: "미정", bg: "var(--vote-draw)" },
  { v: "notGoing", label: "불참", bg: "var(--vote-lose)" },
];

// 홈 다음 경기 카드: 탭 한 번으로 참석 투표 + 응답 현황 + 라인업
export function NextMatchActions({
  matchId,
  current,
  hasLineup,
  summary,
  canVote,
}: {
  matchId: string;
  current: AttendStatus | null;
  hasLineup: boolean;
  summary: AttendanceSummary;
  canVote: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  // 서버 값과 다를 때만 내 투표를 낙관적으로 반영한다 (저장 후 새로고침되면 서버 값 사용)
  const [optimistic, setOptimistic] = useState<{ from: AttendStatus | null; to: AttendStatus } | null>(null);
  const mine = optimistic && optimistic.from === current ? optimistic.to : current;

  const counts = { ...summary };
  if (mine !== current) {
    if (current) counts[current] -= 1;
    else counts.noResponse -= 1;
    if (mine) counts[mine] += 1;
  }

  function vote(v: AttendStatus) {
    if (!canVote || v === mine) return;
    setOptimistic({ from: current, to: v });
    start(async () => {
      const result = await setAttendance(matchId, v);
      if (!result.ok) { setOptimistic(null); toast(result.message); return; }
      toast(`${OPTS.find((o) => o.v === v)!.label}(으)로 체크됐어요`);
      router.refresh();
    });
  }

  return (
    <div>
      <div className="flex gap-2" role="group" aria-label="이번 경기 참석 투표">
        {OPTS.map((o) => {
          const on = mine === o.v;
          return (
            <button
              key={o.v}
              type="button"
              disabled={!canVote}
              aria-pressed={on}
              onClick={() => vote(o.v)}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-1 rounded-[12px] text-[14px] font-extrabold disabled:opacity-60"
              style={on ? { background: o.bg, color: "#fff" } : { background: "var(--sdn-surface-2)", color: "var(--sdn-muted)" }}
            >
              {on && <Check size={15} strokeWidth={3} aria-hidden />}{o.label}
            </button>
          );
        })}
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 text-[12px] text-muted">
        <span aria-live="polite">
          참석 <b className="text-fg">{counts.going}</b> · 미정 {counts.undecided} · 불참 {counts.notGoing}{counts.noResponse > 0 && ` · 미응답 ${counts.noResponse}`}
        </span>
        <Link href={`/matches/${matchId}/attend`} className="flex shrink-0 items-center font-bold text-accent">
          명단·댓글 <ChevronRight size={14} aria-hidden />
        </Link>
      </div>
      {canVote && !mine && !pending && <p className="mt-1.5 text-[12px] text-subtle">탭 한 번이면 저장돼요. 바뀌면 언제든 다시 누르세요.</p>}

      <div className="mt-3">
        {hasLineup ? (
          <Link href={`/matches/${matchId}/formation`} className="flex min-h-10 items-center justify-center gap-1.5 rounded-[12px] bg-tint text-[13px] font-bold text-accent">
            <Shirt size={15} aria-hidden /> 라인업 보기
          </Link>
        ) : (
          <div className="flex min-h-10 items-center justify-center gap-1.5 rounded-[12px] bg-sunken text-[13px] font-medium text-subtle">
            <Lock size={14} aria-hidden /> 라인업 준비중
          </div>
        )}
      </div>
    </div>
  );
}
