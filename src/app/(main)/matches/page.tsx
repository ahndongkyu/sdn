import Link from "next/link";
import { Plus } from "lucide-react";
import { getMatches } from "@/lib/data/matches";
import { getFormation } from "@/lib/data/formations";
import { getMyProfile } from "@/lib/data/auth";
import { MatchList } from "@/components/match/match-list";
import { isManagerRole } from "@/lib/roles";
import { isPast } from "@/lib/match-status";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// 라인업이 하나라도 배치돼 있으면 true (기본·쿼터별·자체전 B팀 모두)
async function hasLineup(matchId: string) {
  try {
    const layout = await getFormation(matchId);
    return Object.entries(layout ?? {}).some(([key, v]) => key !== "teams" && "assignments" in v && v.assignments.length > 0);
  } catch {
    return false;
  }
}

export default async function MatchesPage({ searchParams }: { searchParams: SearchParams }) {
  const [matches, profile, query] = await Promise.all([getMatches(), getMyProfile(), searchParams]);
  const role = (profile?.members as { role?: string } | null)?.role;
  const isManager = isManagerRole(role);
  const rawYear = Array.isArray(query.year) ? query.year[0] : query.year;
  const parsedYear = Number(rawYear);
  const initialYear = Number.isInteger(parsedYear) && parsedYear >= 2000 && parsedYear <= 2100
    ? parsedYear
    : new Date().getFullYear();

  const next = matches.filter((m) => !isPast(m)).sort((a, b) => a.match_date.localeCompare(b.match_date))[0];
  const nextHasLineup = next ? await hasLineup(next.id) : false;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-title-1 font-bold text-fg">경기 일정</h1>
        {isManager && (
          <Link href="/admin/matches/new" className="flex min-h-11 items-center gap-1 rounded-xl bg-accent px-4 text-body-sm font-bold text-white">
            <Plus size={16} aria-hidden /> 경기 등록
          </Link>
        )}
      </div>

      {matches.length === 0 ? (
        <div className="rounded-2xl border border-line bg-card soft-card px-4 py-10 text-center text-body-sm text-muted">아직 등록된 경기가 없어요.</div>
      ) : (
        <MatchList matches={matches} initialYear={initialYear} isManager={isManager} nextHasLineup={nextHasLineup} />
      )}
    </div>
  );
}
