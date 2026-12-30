"use client";

import { useState } from "react";
import { Crown } from "lucide-react";
import { POSITION_COLOR } from "@/lib/mock";
import type { MemberStat } from "@/lib/data/stats";

const TABS: { label: string; unit: string; get: (s: MemberStat) => number }[] = [
  { label: "득점왕", unit: "골", get: (s) => s.goals },
  { label: "도움왕", unit: "도움", get: (s) => s.assists },
  { label: "공격P", unit: "P", get: (s) => s.attackPoints },
  { label: "출석왕", unit: "경기", get: (s) => s.games },
];

// 원 안 표시: 상세포지션 있으면 그걸(WF·CM…), 없으면 일반 포지션(FW/MF…)
const posText = (s: MemberStat) => s.position2 || s.position1;
const subText = (s: MemberStat, isAttend: boolean) => (isAttend ? `출석률 ${s.attendRate}%` : `${s.games}경기`);

export function RankingList({ stats }: { stats: MemberStat[] }) {
  const [tab, setTab] = useState(0);
  const t = TABS[tab];
  const isAttend = t.label === "출석왕";
  const ranked = [...stats].filter((s) => t.get(s) > 0).sort((a, b) => t.get(b) - t.get(a));
  const first = ranked[0];
  const second = ranked[1];
  const third = ranked[2];
  const rest = ranked.slice(3);
  const listMax = rest.length ? t.get(rest[0]) : 1;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
        {TABS.map((tb, i) => (
          <button
            key={tb.label}
            onClick={() => setTab(i)}
            aria-pressed={i === tab}
            className="min-h-11 rounded-xl border border-line bg-card text-body-sm font-bold text-muted aria-pressed:border-action aria-pressed:bg-action aria-pressed:text-white"
          >
            {tb.label}
          </button>
        ))}
      </div>

      {ranked.length === 0 ? (
        <div className="rounded-xl border border-divider bg-card soft-card px-4 py-12 text-center text-body-sm text-muted">아직 {t.label} 기록이 없어요.</div>
      ) : (
        <>
          {/* 1등 히어로 */}
          {first && (
            <div className="soft-card-lg relative flex items-center gap-3 overflow-hidden rounded-2xl bg-panel p-4 text-white">
              <Disc s={first} size={54} font={15} rank={1} borderClass="border-panel" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1 text-title-3 font-extrabold">
                  <Crown size={14} className="shrink-0" style={{ color: "#f5c451" }} aria-hidden /> <span className="truncate">{first.name}</span>
                </div>
                <div className="mt-0.5 text-caption text-onpanelmuted">{first.games}경기 · {first.goals}골 · {first.assists}도움</div>
              </div>
              <div className="shrink-0 text-right text-display font-extrabold leading-none tabular-nums">
                {t.get(first)}<span className="ml-0.5 text-caption font-bold text-onpanelmuted">{t.unit}</span>
              </div>
            </div>
          )}

          {/* 2·3등 */}
          {(second || third) && (
            <div className="grid grid-cols-2 gap-2 max-[360px]:grid-cols-1">
              {[second, third].map((s, i) =>
                s ? (
                  <div key={s.id} className="soft-card flex min-w-0 items-center gap-2 rounded-xl border border-divider bg-card p-3">
                    <Disc s={s} size={38} font={12} rank={i + 2} borderClass="border-card" />
                    <div className="min-w-0 flex-1">
                      <div className="text-body font-bold [overflow-wrap:anywhere]">{s.name}</div>
                      <div className="mt-0.5 text-caption text-muted">{subText(s, isAttend)}</div>
                    </div>
                    <div className="shrink-0 text-body font-extrabold tabular-nums">
                      {t.get(s)}<span className="text-caption font-bold text-muted">{t.unit}</span>
                    </div>
                  </div>
                ) : (
                  null
                ),
              )}
            </div>
          )}

          {/* 4등~ */}
          {rest.length > 0 && (
            <div>
              <div className="mb-2 mt-1 flex items-center justify-between px-0.5">
                <span className="text-caption font-bold text-muted">전체 랭킹</span>
                <span className="text-caption text-muted">{ranked.length}명</span>
              </div>
              <div className="space-y-2">
                {rest.map((s, i) => {
                  const c = POSITION_COLOR[s.position1];
                  return (
                    <div key={s.id} className="relative flex items-center gap-3 overflow-hidden rounded-xl border border-divider bg-card px-3 py-2">
                      <span className="absolute inset-y-0 left-0 rounded-xl bg-sunken" style={{ width: `${(t.get(s) / listMax) * 100}%` }} aria-hidden />
                      <span className="relative w-4 shrink-0 text-center text-caption font-extrabold text-subtle tabular-nums">{i + 4}</span>
                      <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-badge font-extrabold tracking-tight text-white" style={{ background: c }}>{posText(s)}</span>
                      <div className="relative min-w-0 flex-1">
                        <div className="truncate text-body-sm font-medium">{s.name}</div>
                        <div className="text-caption text-muted">{subText(s, isAttend)}</div>
                      </div>
                      <span className="relative shrink-0 text-body-sm font-extrabold tabular-nums">
                        {t.get(s)}<span className="text-caption font-bold text-muted">{t.unit}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// 상세포지션 원 + 순위 메달 배지
function Disc({ s, size, font, rank, borderClass }: { s: MemberStat; size: number; font: number; rank: number; borderClass: string }) {
  const c = POSITION_COLOR[s.position1];
  const medal = rank === 1 ? { bg: "#f5c451", fg: "#3a1c00" } : rank === 2 ? { bg: "#c7ccd6", fg: "#3a3f47" } : { bg: "#dda574", fg: "#3a1c00" };
  const badge = size >= 50 ? 19 : 16;
  return (
    <div
      className="relative flex shrink-0 items-center justify-center rounded-full font-extrabold tracking-tight text-white"
      style={{ width: size, height: size, fontSize: font, background: c }}
    >
      {posText(s)}
      <span
        className={`absolute -bottom-1 -right-1 flex items-center justify-center rounded-full border-2 font-extrabold ${borderClass}`}
        style={{ width: badge, height: badge, fontSize: badge >= 19 ? 10 : 9, background: medal.bg, color: medal.fg }}
      >
        {rank}
      </span>
    </div>
  );
}
