import Link from "next/link";
import { CalendarCheck, ChevronRight, Flame, Goal, Handshake } from "lucide-react";
import { getMyProfile } from "@/lib/data/auth";
import { getSeasonRecap } from "@/lib/data/recap";
import { normalizeSeason } from "@/lib/season";
import { RecapMyCard } from "@/components/stats/recap-my-card";
import { PageHeader } from "@/components/ui/page-header";

const AWARD_ICON: Record<string, typeof Goal> = { 득점왕: Goal, 도움왕: Handshake, 출석왕: CalendarCheck, 공격P: Flame };

export default async function SeasonRecapPage({ searchParams }: { searchParams: Promise<{ season?: string }> }) {
  const sp = await searchParams;
  const season = normalizeSeason(sp.season ? parseInt(sp.season, 10) : undefined);
  const profile = await getMyProfile();
  const recap = await getSeasonRecap(season, (profile?.member_id as string | null) ?? null);
  const { team } = recap;

  return (
    <div className="space-y-4">
      <PageHeader back={`/stats?season=${season}`} title={`${season} 시즌 결산`} right={<span className="max-w-28 break-keep text-right text-caption text-muted">{recap.asOf}</span>} />

      <section className="hero-card p-4" aria-label="팀 시즌 성적">
        <div className="relative flex items-center justify-between">
          <span className="text-caption font-bold" style={{ color: "var(--sdn-hero-accent)" }}>팀 시즌 성적</span>
          <span className="text-caption" style={{ color: "var(--sdn-on-hero-sub)" }}>정규 매치 {team.count}경기</span>
        </div>
        <div className="relative mt-4 flex items-center justify-between gap-2">
          <div>
            <div className="text-display font-extrabold leading-none tracking-[-1.5px] tabular-nums" style={{ color: "var(--sdn-hero-num)" }}>
              {team.winRate}<span className="text-title-1">%</span>
            </div>
            <div className="mt-2 break-keep text-caption text-onpanelmuted">승률 · 득실 {team.gf}:{team.ga}</div>
          </div>
          <div className="flex shrink-0 gap-2">
            {([["승", team.win], ["무", team.draw], ["패", team.loss]] as const).map(([label, value]) => (
              <div key={label} className="min-w-11 rounded-xl px-2 py-2 text-center" style={{ background: "var(--sdn-hero-chip)" }}>
                <div className="text-title-3 font-extrabold text-white tabular-nums">{value}</div>
                <div className="mt-0.5 text-caption text-onpanelmuted">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {recap.me && <RecapMyCard me={recap.me} season={season} />}

      {recap.hasSelfMatches && <p className="break-keep text-body-sm text-muted">득점·도움은 정규 매치 기준 · 출석은 자체전 포함</p>}
      <section aria-label="부문별 1위" className="grid grid-cols-2 gap-3 max-[360px]:grid-cols-1">
        {recap.awards.map((a) => {
          const Icon = AWARD_ICON[a.label];
          return (
            <div key={a.label} className="min-w-0 rounded-2xl border border-line bg-card p-4 soft-card">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-body-sm font-bold text-muted">
                  {Icon && <Icon size={16} className="text-accent-strong" aria-hidden />} {a.label}
                </h2>
                {a.names.length > 0 && <span className="text-body font-bold tabular-nums text-fg">{a.value}{a.unit}</span>}
              </div>
              {a.names.length > 0 ? (
                <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-body font-bold text-fg">
                  {a.names.map((name, index) => <li key={index} className="[overflow-wrap:anywhere]">{name}</li>)}
                </ul>
              ) : <div className="mt-2 text-body-sm text-muted">기록 없음</div>}
            </div>
          );
        })}
      </section>

      <section className="rounded-2xl border border-line bg-card p-4 soft-card" aria-labelledby="recap-highlights">
        <h2 id="recap-highlights" className="text-title-3 font-bold text-fg">시즌 하이라이트</h2>
        <dl className="mt-3 space-y-3 text-body-sm">
          {recap.highlights.map((h) => (
            <div key={h.label} className="flex justify-between gap-3">
              <dt className="shrink-0 text-muted">{h.label}</dt>
              <dd className="min-w-0 break-keep text-right font-bold [overflow-wrap:anywhere]">{h.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Link href={`/stats?season=${season}`} className="flex min-h-12 items-center justify-center gap-1 rounded-xl bg-tint text-body font-bold text-accent-strong">
        전체 순위 보기 <ChevronRight size={15} aria-hidden />
      </Link>
    </div>
  );
}
