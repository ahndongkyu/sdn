// 경기 결과 라벨·색 (홈·경기 목록·경기 상세 공통)
export type ResultTone = "win" | "lose" | "draw" | "team-a" | "team-b";
export type MatchResult = { label: string; short: string; tone: ResultTone };

/** 점수가 없으면 null. 자체전은 A팀(score_for) : B팀(score_against). */
export function matchResult(scoreFor: number | null, scoreAgainst: number | null, selfMatch = false): MatchResult | null {
  if (scoreFor === null || scoreAgainst === null) return null;
  if (scoreFor === scoreAgainst) return { label: "무승부", short: "무", tone: "draw" };
  if (selfMatch) return scoreFor > scoreAgainst ? { label: "A팀 승", short: "A승", tone: "team-a" } : { label: "B팀 승", short: "B승", tone: "team-b" };
  return scoreFor > scoreAgainst ? { label: "승리", short: "승", tone: "win" } : { label: "패배", short: "패", tone: "lose" };
}
