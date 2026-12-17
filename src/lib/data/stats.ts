import { createClient } from "@/lib/supabase/server";
import type { Position } from "@/lib/mock";
import { currentSeason } from "@/lib/season";
import { todayInSeoul } from "@/lib/date";

export type MemberStat = {
  id: string;
  name: string;
  position1: Position;
  position2: string | null; // 상세 포지션 코드 (WF·CF·CM…)
  goals: number;
  assists: number;
  attackPoints: number; // 득점 + 도움
  games: number; // 참석(출전) 경기 수
  attendRate: number; // %
};

export type SeasonMatch = { id: string; match_date: string; opponent: string; type: string; score_for: number | null; score_against: number | null };
type SeasonMember = { id: string; name: string; position1: string; position2: string | null; member_numbers: { uniform: string; number: number }[] | null };

const PAGE = 1000;

// 조회 한도(기본 1,000행)에 걸려 기록이 잘리지 않도록 끝까지 나눠 받는다.
async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw new Error("기록을 불러오지 못했어요. 다시 시도해주세요.");
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) return out;
  }
}

// 시즌(연도) 중 오늘까지 진행된(취소 제외) 경기와 그 경기들의 득점·참석 기록
export async function loadSeason(season: number) {
  const supabase = await createClient();
  const today = todayInSeoul();
  const end = `${season}-12-31` < today ? `${season}-12-31` : today;
  const [members, matches] = await Promise.all([
    fetchAll<SeasonMember>((from, to) => supabase.from("members").select("id, name, position1, position2, member_numbers(uniform, number)").eq("status", "active").order("id").range(from, to)),
    fetchAll<SeasonMatch>((from, to) => supabase.from("matches").select("id, match_date, opponent, type, score_for, score_against")
      .gte("match_date", `${season}-01-01`).lte("match_date", end).neq("status", "cancelled").order("id").range(from, to)),
  ]);
  const ids = matches.map((m) => m.id);
  const [goals, attendances] = ids.length
    ? await Promise.all([
      fetchAll<{ match_id: string; scorer_id: string | null; assist_id: string | null }>((from, to) => supabase.from("goals").select("match_id, scorer_id, assist_id").in("match_id", ids).order("id").range(from, to)),
      fetchAll<{ match_id: string; member_id: string }>((from, to) => supabase.from("attendances").select("match_id, member_id").eq("status", "going").not("member_id", "is", null).in("match_id", ids).order("id").range(from, to)),
    ])
    : [[], []];
  return { members, matches, goals, attendances };
}

/**
 * 기록 기준: 출석(경기 수·출석률)은 자체전 포함, 득점·도움은 기본 정규 매치만.
 * includeSelfGoals=true면 자체전 득점·도움도 합산한다.
 */
export function memberStatsFrom({ members, matches, goals, attendances }: Awaited<ReturnType<typeof loadSeason>>, includeSelfGoals = false): MemberStat[] {
  const g: Record<string, number> = {};
  const a: Record<string, number> = {};
  const games: Record<string, number> = {};
  const selfIds = new Set(matches.filter((m) => m.type === "self").map((m) => m.id));
  for (const row of goals) {
    if (!includeSelfGoals && selfIds.has(row.match_id)) continue;
    if (row.scorer_id) g[row.scorer_id] = (g[row.scorer_id] ?? 0) + 1;
    if (row.assist_id) a[row.assist_id] = (a[row.assist_id] ?? 0) + 1;
  }
  for (const row of attendances) games[row.member_id] = (games[row.member_id] ?? 0) + 1;
  const total = matches.length;

  return members.map((m) => {
    const goalsN = g[m.id] ?? 0;
    const assistsN = a[m.id] ?? 0;
    const gamesN = games[m.id] ?? 0;
    return {
      id: m.id,
      name: m.name,
      position1: m.position1 as Position,
      position2: m.position2 ?? null,
      goals: goalsN,
      assists: assistsN,
      attackPoints: goalsN + assistsN,
      games: gamesN,
      attendRate: total ? Math.round((gamesN / total) * 100) : 0,
    };
  });
}

export async function getMemberStats(season: number = currentSeason(), includeSelfGoals = false): Promise<MemberStat[]> {
  return memberStatsFrom(await loadSeason(season), includeSelfGoals);
}

/** 기록 페이지용: 순위 + 이번 시즌 자체전 득점 기록이 있는지 (없으면 기준 토글을 숨긴다) */
export async function getStatsPage(season: number, includeSelfGoals: boolean): Promise<{ stats: MemberStat[]; hasSelfGoals: boolean }> {
  const data = await loadSeason(season);
  const selfIds = new Set(data.matches.filter((m) => m.type === "self").map((m) => m.id));
  return { stats: memberStatsFrom(data, includeSelfGoals), hasSelfGoals: data.goals.some((g) => selfIds.has(g.match_id)) };
}

export async function getMemberStat(id: string, season: number = currentSeason()): Promise<MemberStat | null> {
  const all = await getMemberStats(season);
  return all.find((s) => s.id === id) ?? null;
}
