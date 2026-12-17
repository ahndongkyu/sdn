import { createClient } from "@/lib/supabase/server";
import { loadSeason, memberStatsFrom, type MemberStat, type SeasonMatch } from "@/lib/data/stats";
import { todayInSeoul } from "@/lib/date";

export type Award = { label: string; unit: string; value: number; names: string[] };
export type TeamRecord = { count: number; win: number; draw: number; loss: number; gf: number; ga: number; winRate: number };
export type MyRecap = MemberStat & { number: number | null; goalRank: number | null; myWinRate: number | null; myRecordGames: number };
export type SeasonRecap = {
  season: number;
  /** 시즌이 끝났는지 (해가 지났거나 남은 경기가 없음) */
  finished: boolean;
  asOf: string;
  team: TeamRecord;
  awards: Award[];
  highlights: { label: string; value: string }[];
  me: MyRecap | null;
  /** 이번 시즌에 자체전이 있었는지 (기록 기준 안내용) */
  hasSelfMatches: boolean;
};

const month = (date: string) => `${Number(date.slice(5, 7))}월`;
const scored = (m: SeasonMatch) => m.type === "match" && m.score_for !== null && m.score_against !== null;

function teamRecord(matches: SeasonMatch[]): TeamRecord {
  const played = matches.filter(scored);
  let win = 0, draw = 0, loss = 0, gf = 0, ga = 0;
  for (const m of played) {
    gf += m.score_for!; ga += m.score_against!;
    if (m.score_for! > m.score_against!) win++;
    else if (m.score_for! < m.score_against!) loss++;
    else draw++;
  }
  return { count: played.length, win, draw, loss, gf, ga, winRate: played.length ? Math.round((win / played.length) * 100) : 0 };
}

function award(stats: MemberStat[], label: string, unit: string, get: (s: MemberStat) => number): Award {
  const top = Math.max(0, ...stats.map(get));
  return { label, unit, value: top, names: top > 0 ? stats.filter((s) => get(s) === top).map((s) => s.name) : [] };
}

export async function getSeasonRecap(season: number, myMemberId: string | null): Promise<SeasonRecap> {
  const data = await loadSeason(season);
  const stats = memberStatsFrom(data);
  const today = todayInSeoul();
  const matches = [...data.matches].sort((a, b) => a.match_date.localeCompare(b.match_date));
  const played = matches.filter(scored);

  // 남은 경기가 있으면 아직 진행 중인 시즌
  const supabase = await createClient();
  const { count: remaining } = await supabase.from("matches").select("id", { count: "exact", head: true })
    .gt("match_date", today).lte("match_date", `${season}-12-31`).neq("status", "cancelled");
  const finished = `${season}-12-31` < today || (remaining ?? 0) === 0;

  const highlights: { label: string; value: string }[] = [];
  const best = [...played].sort((a, b) => (b.score_for! - b.score_against!) - (a.score_for! - a.score_against!) || b.score_for! - a.score_for!)[0];
  if (best && best.score_for! > best.score_against!) highlights.push({ label: "최다 골 차 승리", value: `${best.score_for}:${best.score_against} vs ${best.opponent} (${month(best.match_date)})` });
  let run = 0, bestRun = 0, runStart = "", bestFrom = "", bestTo = "";
  for (const m of played) {
    if (m.score_for! >= m.score_against!) {
      if (run === 0) runStart = m.match_date;
      run++;
      if (run > bestRun) { bestRun = run; bestFrom = runStart; bestTo = m.match_date; }
    } else run = 0;
  }
  if (bestRun >= 2) highlights.push({ label: "최장 무패", value: `${bestRun}경기 (${month(bestFrom)}${month(bestFrom) !== month(bestTo) ? `~${month(bestTo)}` : ""})` });
  const withUs = new Set(data.attendances.map((a) => a.member_id)).size;
  const ids = matches.map((m) => m.id);
  const { data: guests } = ids.length ? await supabase.from("guests").select("name").in("match_id", ids) : { data: [] };
  const guestNames = new Set((guests ?? []).map((g) => (g.name as string).trim()));
  highlights.push({ label: "함께 뛴 사람", value: `회원 ${withUs}명${guestNames.size ? ` · 용병 ${guestNames.size}명` : ""}` });

  let me: MyRecap | null = null;
  const mine = myMemberId ? stats.find((s) => s.id === myMemberId) : null;
  if (mine && mine.games > 0) {
    const member = data.members.find((m) => m.id === mine.id);
    const myMatchIds = new Set(data.attendances.filter((a) => a.member_id === mine.id).map((a) => a.match_id));
    const myPlayed = played.filter((m) => myMatchIds.has(m.id));
    const myWins = myPlayed.filter((m) => m.score_for! > m.score_against!).length;
    me = {
      ...mine,
      number: member?.member_numbers?.[0]?.number ?? null,
      goalRank: mine.goals > 0 ? 1 + stats.filter((s) => s.goals > mine.goals).length : null,
      myWinRate: myPlayed.length ? Math.round((myWins / myPlayed.length) * 100) : null,
      myRecordGames: myPlayed.length,
    };
  }

  return {
    season,
    finished,
    asOf: finished ? `${season}-12-31` < today ? "시즌 종료" : "시즌 마지막 경기까지" : `${Number(today.slice(5, 7))}/${Number(today.slice(8, 10))} 기준 · 진행 중`,
    team: teamRecord(matches),
    awards: [
      award(stats, "득점왕", "골", (s) => s.goals),
      award(stats, "도움왕", "도움", (s) => s.assists),
      award(stats, "출석왕", "경기", (s) => s.games),
      award(stats, "공격P", "P", (s) => s.attackPoints),
    ],
    highlights,
    me,
    hasSelfMatches: matches.some((m) => m.type === "self"),
  };
}
