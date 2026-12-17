import { notFound } from "next/navigation";
import { getMatch, getMatchAttendances, getMatchGoals } from "@/lib/data/matches";
import { getGuests } from "@/lib/data/guests";
import { getMyProfile } from "@/lib/data/auth";
import { getMembers } from "@/lib/data/members";
import { getFormation, type TeamsJson } from "@/lib/data/formations";
import { ResultEditor } from "@/components/match/result-editor";
import { MatchWorkflow } from "@/components/match/match-workflow";
import { formatDateKo } from "@/lib/format";
import { getMemberStats } from "@/lib/data/stats";

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const match = await getMatch(id);
  if (!match) notFound();
  const self = match.type === "self";
  const [attendances, goals, members, guests, profile, formation, seasonStats] = await Promise.all([
    getMatchAttendances(id), getMatchGoals(id), getMembers(), getGuests(id), getMyProfile(), getFormation(id),
    getMemberStats(Number(match.match_date.slice(0, 4)), self),
  ]);
  const goalRank = Object.fromEntries(seasonStats.map((m) => [m.id, m.goals]));
  // 자체전 팀 구성 (라인업의 팀 나누기)
  const rawTeams = formation?.teams as TeamsJson | undefined;
  const teamOf: Record<string, "A" | "B"> = self && rawTeams?.A ? Object.fromEntries([...rawTeams.A.map((id) => [id, "A"] as const), ...rawTeams.B.map((id) => [id, "B"] as const)]) : {};
  const pool = [...attendances.filter((a) => a.status === "going" && a.members)
    .map((a) => ({ id: a.members!.id, name: a.members!.name })), ...guests.map(g => ({ id: `guest:${g.id}`, name: `${g.name} (용병)` }))];
  const sub = `${self ? "자체전" : `vs ${match.opponent}`} · ${formatDateKo(match.match_date).full}`;
  return (
    <div className="space-y-4">
      <MatchWorkflow matchId={id} current={3} title="경기 기록" sub={sub} />
      {match.status === "cancelled" ? <p className="rounded-2xl bg-card p-6 text-center text-body-sm text-muted">취소된 경기는 기록할 수 없어요.</p> : (
        <ResultEditor key={`${id}:${profile?.id}:${match.result_revision}`} userId={profile?.id ?? ""} matchId={id} opponent={match.opponent} initialFor={match.score_for ?? goals.length} initialAgainst={match.score_against ?? 0}
          revision={match.result_revision} initialGoals={goals} pool={pool} selfMatch={self} teamOf={teamOf} goalRank={goalRank} names={Object.fromEntries([...members.map((m) => [m.id, m.name]), ...guests.map(g => [`guest:${g.id}`, `${g.name} (용병)`])])} />
      )}
    </div>
  );
}
