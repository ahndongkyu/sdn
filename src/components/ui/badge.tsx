import type { ReactNode } from "react";
import { matchResult } from "@/lib/match-result";
import { POSITION_BADGE, type PositionArea } from "@/lib/position-colors";

// 배지는 모두 "연한 배경 + 진한 글자", 글자 badge(11) 굵게
export type BadgeTone = "win" | "lose" | "draw" | "accent" | "neutral" | "team-a" | "team-b";
const TONE: Record<BadgeTone, string> = {
  win: "bg-win-soft text-win-tx",
  lose: "bg-lose-soft text-lose-tx",
  draw: "bg-draw-soft text-draw-tx",
  accent: "bg-tint text-accent-strong",
  neutral: "bg-sunken text-muted",
  "team-a": "bg-team-a-soft text-team-a-tx",
  "team-b": "bg-team-b-soft text-team-b-tx",
};

export function Badge({ tone = "neutral", children, className = "" }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return <span className={`inline-flex h-[22px] shrink-0 items-center rounded-full px-2 text-badge font-bold ${TONE[tone]} ${className}`}>{children}</span>;
}

export function ResultBadge({ scoreFor, scoreAgainst, selfMatch, short }: { scoreFor: number | null; scoreAgainst: number | null; selfMatch?: boolean; short?: boolean }) {
  const result = matchResult(scoreFor, scoreAgainst, selfMatch);
  if (!result) return null;
  return <Badge tone={result.tone}>{short ? result.short : result.label}</Badge>;
}

/** 포지션 칩: 색은 큰 구분(GK·DF·MF·FW), 글자는 상세 포지션(CF·CDM…)도 가능 */
export function PositionBadge({ area, label }: { area: PositionArea; label?: string }) {
  const color = POSITION_BADGE[area];
  return (
    <span className="inline-flex h-5 min-w-[30px] shrink-0 items-center justify-center rounded-lg px-2 text-badge font-bold" style={{ background: color.bg, color: color.fg }}>
      {label ?? area}
    </span>
  );
}
