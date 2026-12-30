import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";

const STEPS = [
  { label: "참석", path: (id: string) => `/admin/matches/${id}/attendance` },
  { label: "포메이션", path: (id: string) => `/matches/${id}/formation` },
  { label: "경기 기록", path: (id: string) => `/admin/matches/${id}/result` },
] as const;

/**
 * 경기 진행 3단계(참석 → 포메이션 → 경기 기록) 공통 머리.
 * 단계는 눌러서 이동할 수 있다. onNavigate가 있으면(자동 저장 중인 화면) 이동 전에 저장을 맡긴다.
 */
export function MatchWorkflow({ matchId, current, title, sub, onNavigate, disabled }: {
  matchId: string;
  current: 1 | 2 | 3;
  title: string;
  sub?: string;
  onNavigate?: (path: string) => void;
  disabled?: boolean;
}) {
  const go = (path: string) => onNavigate ? (e: React.MouseEvent) => { e.preventDefault(); if (!disabled) onNavigate(path); } : undefined;
  return (
    <header className="space-y-2">
      <div className="flex items-center gap-1">
        <Link href={`/matches/${matchId}`} onClick={go(`/matches/${matchId}`)} aria-label="경기 상세로" className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-xl text-fg">
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-title-2 font-bold text-fg">{title}</h1>
        <span className="inline-flex h-[22px] items-center rounded-full bg-tint px-2 text-badge font-bold text-accent-strong">운영진</span>
      </div>
      <ol aria-label="경기 진행 단계" className="flex gap-2">
        {STEPS.map((s, i) => {
          const n = i + 1;
          const on = n === current;
          const done = n < current;
          return (
            <li key={s.label} className="min-w-0 flex-1">
              <Link href={s.path(matchId)} onClick={go(s.path(matchId))} aria-current={on ? "step" : undefined}
                className={`flex min-h-11 items-start gap-1 border-t-[3px] pt-2 text-caption ${on ? "border-accent font-bold text-accent-strong" : done ? "border-accent/40 text-accent-strong" : "border-line text-muted"}`}>
                {done ? <Check size={14} strokeWidth={3} className="shrink-0" aria-hidden /> : <span className="tabular-nums">{n}</span>}
                <span className="truncate">{s.label}</span>
              </Link>
            </li>
          );
        })}
      </ol>
      {sub && <p className="text-body-sm text-muted">{sub}</p>}
    </header>
  );
}
