import { getStatsPage } from "@/lib/data/stats";
import { RankingList } from "@/components/stats/ranking";
import { SeasonSelector } from "@/components/stats/season-selector";
import { seasonList, normalizeSeason } from "@/lib/season";
import Link from "next/link";
import { Trophy, ChevronRight } from "lucide-react";

export default async function StatsPage({ searchParams }: { searchParams: Promise<{ season?: string; scope?: string }> }) {
  const sp = await searchParams;
  const season = normalizeSeason(sp.season ? parseInt(sp.season, 10) : undefined);
  // 득점·도움 기준: 기본 정규 매치, scope=all이면 자체전 포함 (출석은 항상 자체전 포함)
  const withSelf = sp.scope === "all";
  const { stats, hasSelfGoals } = await getStatsPage(season, withSelf);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-title-1 font-bold text-fg">기록</h1>
        <SeasonSelector seasons={seasonList()} current={season} />
      </div>

      <Link href={`/stats/recap?season=${season}`} className="flex min-h-12 items-center gap-2 rounded-xl border border-line bg-card px-4 text-body-sm font-bold soft-card">
        <Trophy size={16} className="text-accent" aria-hidden /> <span className="flex-1">{season} 시즌 결산 · 내 시즌 카드</span> <ChevronRight size={16} className="text-subtle" aria-hidden />
      </Link>

      {hasSelfGoals && <div className="flex items-center justify-between gap-2">
        <div className="flex shrink-0 gap-2 rounded-xl border border-line bg-card p-1" role="group" aria-label="득점·도움 기준">
          {([[false, "정규 매치"], [true, "자체전 포함"]] as const).map(([value, label]) => (
            <Link key={label} href={`/stats?season=${season}${value ? "&scope=all" : ""}`} aria-current={withSelf === value ? "true" : undefined} replace scroll={false}
              className={`flex min-h-11 items-center rounded-lg px-3 text-body-sm font-bold ${withSelf === value ? "bg-tint text-accent-strong" : "text-muted"}`}>{label}</Link>
          ))}
        </div>
        <span className="break-keep text-right text-caption text-muted">출석은 자체전 포함</span>
      </div>}

      <RankingList stats={stats} />
    </div>
  );
}
