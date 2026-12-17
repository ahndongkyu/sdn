import type { ReactNode } from "react";
import { LINEUP_POSITION_COLORS, lineupPositionColor, slotArea } from "@/lib/lineup-colors";
import { PRESETS, type PlayerPosition, type PoolPlayer, type QuarterLineup } from "@/lib/formation-layout";

export function LineupPitch({ lineup, pool, onSelect, badge, selectedSlot = null, targeting = false, fitArea = null, preferredOf }: {
  lineup: QuarterLineup; pool: PoolPlayer[]; onSelect?: (slot: number) => void;
  /** 탭 배치에서 먼저 고른 자리 */
  selectedSlot?: number | null;
  /** 선수나 자리를 고른 상태라 다음 탭할 자리를 강조 */
  targeting?: boolean;
  /** 먼저 고른 선수의 주 포지션: 이 구역의 빈 자리를 더 진하게 강조 */
  fitArea?: PlayerPosition | null;
  /** 선수의 주 포지션. 배치된 자리와 다르면 원 왼쪽 아래에 작게 표시 */
  preferredOf?: (memberId: string) => PlayerPosition | null;
  /** 배치된 선수 원 오른쪽 위에 붙일 표시 (예: 출전 쿼터 수) */
  badge?: (memberId: string) => ReactNode;
}) {
  return (
    <div className="relative h-[390px] w-full overflow-hidden rounded-2xl lineup-pitch" aria-label="선수 배치도">
      <div aria-hidden className="pointer-events-none absolute inset-3 rounded-sm border border-[var(--lineup-mark)]" />
      <div aria-hidden className="pointer-events-none absolute inset-x-3 top-1/2 border-t border-[var(--lineup-mark)]" />
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 size-[72px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--lineup-mark)]" />
      <div aria-hidden className="pointer-events-none absolute left-1/4 top-3 h-[15%] w-1/2 border border-t-0 border-[var(--lineup-mark)]" />
      <div aria-hidden className="pointer-events-none absolute bottom-3 left-1/4 h-[15%] w-1/2 border border-b-0 border-[var(--lineup-mark)]" />
      {PRESETS[lineup.preset].map((slot, i) => {
        const player = pool.find(p => p.id === lineup.assignments.find(a => a.slot === i)?.memberId);
        const color = lineupPositionColor(slot.label);
        const area = slotArea(slot.label);
        const preferred = player ? preferredOf?.(player.id) : null;
        const preferredColor = preferred && preferred !== area ? LINEUP_POSITION_COLORS[preferred] : null;
        const style = { left: `${slot.x}%`, top: `${slot.y}%`, translate: "-50% -50%" };
        const content = <>
          <span style={player ? { backgroundColor: color.background, color: color.foreground, borderColor: color.border } : undefined} className={`relative mx-auto flex size-8 items-center justify-center rounded-full border text-[11px] font-semibold transition-shadow ${player ? "shadow-sm" : `border-dashed ${targeting ? "border-accent bg-card/70 text-accent" : "border-[var(--lineup-mark)] text-muted"} ${fitArea === area ? "border-2 border-solid" : ""}`} ${selectedSlot === i ? "ring-[3px] ring-accent ring-offset-2 ring-offset-[var(--lineup-grass)]" : ""}`}>{!player && onSelect ? "+" : slot.label}{player && badge?.(player.id)}{preferredColor && <span title={`선호 ${preferred}`} style={{ backgroundColor: preferredColor.background, color: preferredColor.foreground, borderColor: preferredColor.border }} className="absolute -left-3 bottom-0 flex h-[15px] min-w-[22px] items-center justify-center rounded-full border px-0.5 text-[8.5px] font-extrabold leading-none"><span aria-hidden>{preferred}</span><span className="sr-only">선호 포지션 {preferred}</span></span>}</span>
          <span className={`mx-auto mt-1 block w-fit max-w-full truncate rounded-full px-2 text-xs leading-5 ${player ? "lineup-name font-semibold" : "text-muted"}`}>{player?.name ?? (onSelect ? slot.label : "미배정")}</span>
        </>;
        return onSelect ? <button key={i} type="button" data-lineup-slot={i} onClick={() => onSelect(i)} style={style} aria-pressed={selectedSlot === i} aria-label={`${slot.label} ${player?.name ?? "빈 자리"}`} className="absolute min-h-14 w-[19%] rounded-lg text-center">{content}</button>
          : <div key={i} style={style} className="absolute w-[19%] text-center" aria-label={`${slot.label} ${player?.name ?? "미배정"}`}>{content}</div>;
      })}
    </div>
  );
}
