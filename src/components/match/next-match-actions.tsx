"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shirt, Check, ChevronRight } from "lucide-react";
import { setAttendance } from "@/lib/actions/matches";
import type { AttendanceSummary, AttendStatus } from "@/lib/data/matches";
import { toast } from "@/lib/toast";

/** 라인업 칸: 아직 없음 / 나왔음. quarters가 null이면 참석자가 아니라 내 출전은 보여주지 않는다. */
export type NextLineup = { ready: false } | { ready: true; team: "A" | "B" | null; quarters: number[] | null };

const OPTS: { v: AttendStatus; label: string; bg: string }[] = [
  { v: "going", label: "참석", bg: "var(--vote-going)" },
  { v: "undecided", label: "미정", bg: "var(--vote-draw)" },
  { v: "notGoing", label: "불참", bg: "var(--vote-lose)" },
];

// 홈 다음 경기 카드: 탭 한 번으로 참석 투표 + 응답 현황 + 라인업
export function NextMatchActions({
  matchId,
  current,
  lineup,
  summary,
  canVote,
}: {
  matchId: string;
  current: AttendStatus | null;
  lineup: NextLineup;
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

  // 0명인 항목은 빼고 보여준다
  const tally = [
    counts.undecided > 0 && `미정 ${counts.undecided}`,
    counts.notGoing > 0 && `불참 ${counts.notGoing}`,
    counts.noResponse > 0 && `미응답 ${counts.noResponse}`,
  ].filter(Boolean).join(" · ");

  return (
    <div className="mt-4">
      <div className="flex gap-2" role="group" aria-label="이번 경기 참석 투표">
        {OPTS.map((o) => {
          const on = mine === o.v;
          return (
            <button
              key={o.v}
              type="button"
              disabled={!canVote || pending}
              aria-pressed={on}
              onClick={() => vote(o.v)}
              className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl text-body font-bold disabled:opacity-60"
              style={on ? { background: o.bg, color: "#fff" } : { background: "var(--sdn-surface-2)", color: "var(--sdn-muted)" }}
            >
              {on && <Check size={16} strokeWidth={3} aria-hidden />}{o.label}
            </button>
          );
        })}
      </div>

      <Link href={`/matches/${matchId}/attend`} className="mt-2 flex min-h-8 min-w-0 items-center text-body-sm text-muted" aria-live="polite">
        <span className="truncate"><b className="font-bold text-fg">참석 {counts.going}명</b>{tally && ` · ${tally}`}</span>
        <ChevronRight size={14} className="shrink-0" aria-hidden />
      </Link>

      <LineupBox matchId={matchId} lineup={lineup} />
    </div>
  );
}

// 라인업이 나오면 투표 아래에 눈에 띄는 칸: 참석자는 내 출전 쿼터까지 보여준다
function LineupBox({ matchId, lineup }: { matchId: string; lineup: NextLineup }) {
  if (!lineup.ready) {
    return (
      <div className="mt-3 flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-line px-4 text-body-sm text-muted">
        <Shirt size={16} className="shrink-0" aria-hidden />라인업은 아직 준비 중이에요
      </div>
    );
  }
  const { team, quarters } = lineup;
  const bench = quarters !== null && quarters.length === 0;
  const teamLabel = team ? `${team}팀 · ` : "";
  const headline = quarters === null ? "누가 뛰는지 확인해보세요"
    : bench ? `${teamLabel}이번엔 대기`
    : `${teamLabel}${quarters.length === 4 ? "전 쿼터" : `${quarters.length}쿼터`} 출전`;
  return (
    <Link href={`/matches/${matchId}/formation`} className={`mt-3 flex items-center gap-3 rounded-xl py-3 pl-4 pr-3 ${bench ? "bg-sunken" : "bg-tint"}`}>
      <div className="min-w-0 flex-1">
        <div className={`text-caption font-bold ${bench ? "text-muted" : "text-accent-strong"}`}>라인업 나왔어요</div>
        <div className="mt-0.5 text-body font-bold text-fg">{headline}</div>
        {quarters !== null && quarters.length > 0 && (
          <div className="mt-2 flex gap-1" aria-label={`출전 쿼터 ${quarters.join(", ")}`}>
            {[1, 2, 3, 4].map((q) => (
              <span key={q} className={`flex h-5 w-7 items-center justify-center rounded-lg text-badge font-bold ${quarters.includes(q) ? "bg-accent text-white" : "bg-card text-faint"}`}>{q}Q</span>
            ))}
          </div>
        )}
      </div>
      <ChevronRight size={18} className={`shrink-0 ${bench ? "text-muted" : "text-accent-strong"}`} aria-hidden />
    </Link>
  );
}
