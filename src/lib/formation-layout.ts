import type { FormationLayout, LineupJson, TeamsJson } from "./data/formations";

type Slot = { x: number; y: number; label: string };

// 포메이션별 자리값 고정 (세로 피치, 위쪽=공격). 표시 순서 = 이 순서.
export const PRESETS: Record<string, Slot[]> = {
  "4-1-2-3": [
    { x: 50, y: 90, label: "GK" },
    { x: 13, y: 71, label: "LB" }, { x: 38, y: 73, label: "CB" }, { x: 62, y: 73, label: "CB" }, { x: 87, y: 71, label: "RB" },
    { x: 50, y: 53, label: "CDM" },
    { x: 29, y: 35, label: "CM" }, { x: 71, y: 35, label: "CM" },
    { x: 17, y: 13, label: "LW" }, { x: 50, y: 11, label: "ST" }, { x: 83, y: 13, label: "RW" },
  ],
  "4-2-3-1": [
    { x: 50, y: 90, label: "GK" },
    { x: 18, y: 74, label: "LB" }, { x: 40, y: 74, label: "CB" }, { x: 60, y: 74, label: "CB" }, { x: 82, y: 74, label: "RB" },
    { x: 36, y: 58, label: "CDM" }, { x: 64, y: 58, label: "CDM" },
    { x: 22, y: 38, label: "LM" }, { x: 50, y: 36, label: "AM" }, { x: 78, y: 38, label: "RM" },
    { x: 50, y: 18, label: "ST" },
  ],
  "4-3-3": [
    { x: 50, y: 90, label: "GK" },
    { x: 18, y: 72, label: "LB" }, { x: 40, y: 75, label: "CB" }, { x: 60, y: 75, label: "CB" }, { x: 82, y: 72, label: "RB" },
    { x: 28, y: 50, label: "CM" }, { x: 50, y: 46, label: "CDM" }, { x: 72, y: 50, label: "CM" },
    { x: 22, y: 24, label: "LW" }, { x: 50, y: 18, label: "ST" }, { x: 78, y: 24, label: "RW" },
  ],
  "4-4-2": [
    { x: 50, y: 90, label: "GK" },
    { x: 16, y: 72, label: "LB" }, { x: 38, y: 74, label: "CB" }, { x: 62, y: 74, label: "CB" }, { x: 84, y: 72, label: "RB" },
    { x: 16, y: 48, label: "LM" }, { x: 38, y: 50, label: "CM" }, { x: 62, y: 50, label: "CM" }, { x: 84, y: 48, label: "RM" },
    { x: 38, y: 22, label: "ST" }, { x: 62, y: 22, label: "ST" },
  ],
  "3-5-2": [
    { x: 50, y: 90, label: "GK" },
    { x: 30, y: 74, label: "CB" }, { x: 50, y: 74, label: "CB" }, { x: 70, y: 74, label: "CB" },
    { x: 10, y: 54, label: "LM" }, { x: 30, y: 52, label: "CM" }, { x: 50, y: 50, label: "CDM" }, { x: 70, y: 52, label: "CM" }, { x: 90, y: 54, label: "RM" },
    { x: 38, y: 22, label: "ST" }, { x: 62, y: 22, label: "ST" },
  ],
};

export const QUARTERS = [1, 2, 3, 4] as const;
export type QuarterLineup = LineupJson;
export type LineupDraft = { base: QuarterLineup; overrides: Record<number, QuarterLineup> };
export type PlayerPosition = "GK" | "DF" | "MF" | "FW";
/** position: 회원·용병의 주 포지션 (라인업 편집에서 자리 추천에 사용) */
export type PoolPlayer = { id: string; name: string; number: number | null; position?: PlayerPosition | null };

function clean(lineup: QuarterLineup | undefined, ids: Set<string>): QuarterLineup {
  const seen = new Set<string>();
  const slots = new Set<number>();
  return {
    preset: lineup && PRESETS[lineup.preset] ? lineup.preset : "4-1-2-3",
    assignments: (lineup?.assignments ?? []).filter(({ slot, memberId }) => {
      if (!Number.isInteger(slot) || slot < 0 || slot >= 11 || !ids.has(memberId) || seen.has(memberId) || slots.has(slot)) return false;
      seen.add(memberId); slots.add(slot); return true;
    }).sort((a, b) => a.slot - b.slot),
  };
}

function lineupAt(layout: FormationLayout | null, key: string | number): QuarterLineup | undefined {
  const value = layout?.[key];
  return value && "assignments" in value ? value : undefined;
}

/** prefix: 자체전 B팀은 "B:" */
export function readLineup(initial: FormationLayout | null, pool: PoolPlayer[], prefix = ""): LineupDraft {
  const ids = new Set(pool.map(p => p.id));
  const base = clean(lineupAt(initial, `${prefix}base`) ?? lineupAt(initial, `${prefix}1`), ids);
  const overrides: Record<number, QuarterLineup> = {};
  for (const q of QUARTERS) {
    // 과거 쿼터별 저장값은 빈 쿼터까지 보존한다.
    const explicit = lineupAt(initial, `${prefix}override:${q}`);
    const lineup = clean(explicit ?? lineupAt(initial, `${prefix}${q}`), ids);
    if (explicit || (initial && JSON.stringify(lineup) !== JSON.stringify(base))) overrides[q] = lineup;
  }
  return { base, overrides };
}

export function effectiveLineup(draft: LineupDraft, q: number | "base"): QuarterLineup {
  return q === "base" ? draft.base : draft.overrides[q] ?? draft.base;
}

export function updateLineup(draft: LineupDraft, q: number | "base", lineup: QuarterLineup): LineupDraft {
  return q === "base" ? { ...draft, base: lineup } : { ...draft, overrides: { ...draft.overrides, [q]: lineup } };
}

export function serializeLineup(draft: LineupDraft, prefix = ""): FormationLayout {
  return {
    [`${prefix}base`]: draft.base,
    ...Object.fromEntries(QUARTERS.map(q => [`${prefix}${q}`, effectiveLineup(draft, q)])),
    ...Object.fromEntries(Object.entries(draft.overrides).map(([q, lineup]) => [`${prefix}override:${q}`, lineup])),
  };
}

// ---- 자체전: A팀/B팀 ----
export type TeamKey = "A" | "B";
export const TEAMS: TeamKey[] = ["A", "B"];
/** 정규 매치는 A만 쓰고 teams는 비어 있다. */
export type Formation = { A: LineupDraft; B: LineupDraft; teams: Record<string, TeamKey> };

export function teamPool(formation: Formation, pool: PoolPlayer[], team: TeamKey, selfMatch: boolean): PoolPlayer[] {
  return selfMatch ? pool.filter(p => formation.teams[p.id] === team) : pool;
}

export function readFormation(initial: FormationLayout | null, pool: PoolPlayer[], selfMatch: boolean): Formation {
  const teams: Record<string, TeamKey> = {};
  const raw = initial?.teams;
  if (selfMatch && raw && "A" in raw) {
    const ids = new Set(pool.map(p => p.id));
    for (const team of TEAMS) for (const id of (raw as TeamsJson)[team] ?? []) if (ids.has(id) && !teams[id]) teams[id] = team;
  } else if (selfMatch && initial && Object.values(initial).some(v => "assignments" in v && v.assignments.length)) {
    // 팀 나누기 도입 전에 짠 자체전 라인업: 전원을 A팀으로 두어 기존 배치를 보존한다.
    for (const p of pool) teams[p.id] = "A";
  }
  const shell: Formation = { A: { base: { preset: "4-1-2-3", assignments: [] }, overrides: {} }, B: { base: { preset: "4-1-2-3", assignments: [] }, overrides: {} }, teams };
  return {
    teams,
    A: readLineup(initial, teamPool(shell, pool, "A", selfMatch)),
    B: selfMatch ? readLineup(initial, teamPool(shell, pool, "B", selfMatch), "B:") : shell.B,
  };
}

export function serializeFormation(formation: Formation, selfMatch: boolean): FormationLayout {
  if (!selfMatch) return serializeLineup(formation.A);
  const ids = (team: TeamKey) => Object.entries(formation.teams).filter(([, t]) => t === team).map(([id]) => id);
  return { ...serializeLineup(formation.A), ...serializeLineup(formation.B, "B:"), teams: { A: ids("A"), B: ids("B") } };
}

/** 팀 구성을 바꾸면 다른 팀으로 옮긴 선수는 원래 팀 라인업에서 빠진다. */
export function withTeams(formation: Formation, teams: Record<string, TeamKey>, pool: PoolPlayer[]): Formation {
  const next = { ...formation, teams };
  return {
    teams,
    A: readLineup(serializeLineup(formation.A), teamPool(next, pool, "A", true)),
    B: readLineup(serializeLineup(formation.B), teamPool(next, pool, "B", true)),
  };
}

const AREA_ORDER: Record<string, number> = { GK: 0, DF: 1, MF: 2, FW: 3 };
/** 포지션별로 번갈아(뱀 순서) 나눠 두 팀 인원과 포지션이 고르게 되도록 */
export function autoSplit(pool: PoolPlayer[]): Record<string, TeamKey> {
  // 같은 포지션 안에서는 무작위 순서 (섞은 뒤 포지션으로 안정 정렬)
  const shuffled = pool.map(p => ({ p, r: Math.random() })).sort((a, b) => a.r - b.r).map(x => x.p);
  const sorted = shuffled.sort((a, b) => (AREA_ORDER[a.position ?? ""] ?? 4) - (AREA_ORDER[b.position ?? ""] ?? 4));
  const teams: Record<string, TeamKey> = {};
  sorted.forEach((p, i) => { teams[p.id] = i % 4 === 0 || i % 4 === 3 ? "A" : "B"; });
  return teams;
}

/** 1~4쿼터 실제 라인업(별도 배치가 없으면 기본 라인업)을 합산한 선수별 출전 쿼터 수 */
export function quarterCounts(draft: LineupDraft, pool: PoolPlayer[]): Map<string, number> {
  const counts = new Map(pool.map(p => [p.id, 0]));
  for (const q of QUARTERS) {
    for (const { memberId } of effectiveLineup(draft, q).assignments) {
      const count = counts.get(memberId);
      if (count !== undefined) counts.set(memberId, count + 1);
    }
  }
  return counts;
}

export type QuarterTarget = { low: number; high: number };

/** 권장 출전 쿼터: 11자리 × 4쿼터를 참석 인원으로 나눈 값. 한 사람이 4쿼터를 넘게 뛸 수는 없다. */
export function quarterTarget(players: number): QuarterTarget {
  if (players <= 0) return { low: 0, high: 0 };
  const share = Math.min(QUARTERS.length, (11 * QUARTERS.length) / players);
  return { low: Math.floor(share), high: Math.ceil(share) };
}

/** 저장된 라인업에 배치된 선수가 한 명이라도 있으면 true (기본·쿼터별·자체전 B팀 모두) */
export function hasAnyAssignment(layout: FormationLayout | null): boolean {
  return Object.entries(layout ?? {}).some(([key, v]) => key !== "teams" && "assignments" in v && v.assignments.length > 0);
}

/** 1~4쿼터 실제 배치 인원 요약: 모두 같으면 "1~4쿼터 11/11명", 다르면 "쿼터별 11·11·9·11명" */
export function quarterSummary(draft: LineupDraft): string {
  const counts = QUARTERS.map(q => effectiveLineup(draft, q).assignments.length);
  return counts.every(c => c === counts[0]) ? `1~4쿼터 ${counts[0]}/11명` : `쿼터별 ${counts.join("·")}명`;
}

/** 운영진이 라인업 화면을 열 때 볼 칸: 기본이 비어 있고 쿼터별 배치만 있으면 첫 배치 쿼터 */
export function initialEditQuarter(draft: LineupDraft): number | "base" {
  if (draft.base.assignments.length > 0) return "base";
  const first = QUARTERS.find(q => (draft.overrides[q]?.assignments.length ?? 0) > 0);
  return first ?? "base";
}

/** 홈 카드용: 내가 뛰는 쿼터(1~4)와 자체전 팀. 라인업에 없으면 quarters는 빈 배열 */
export function myQuarters(layout: FormationLayout | null, memberId: string, selfMatch: boolean): { team: TeamKey | null; quarters: number[] } {
  const raw = layout?.teams;
  const teams = raw && "A" in raw ? (raw as TeamsJson) : null;
  const team: TeamKey | null = !selfMatch ? null : teams?.B?.includes(memberId) ? "B" : teams?.A?.includes(memberId) || !teams ? "A" : null;
  if (selfMatch && !team) return { team: null, quarters: [] };
  const draft = readLineup(layout, [{ id: memberId, name: "", number: null }], team === "B" ? "B:" : "");
  return { team, quarters: QUARTERS.filter(q => effectiveLineup(draft, q).assignments.some(a => a.memberId === memberId)) };
}
