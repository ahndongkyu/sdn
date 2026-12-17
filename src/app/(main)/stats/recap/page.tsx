import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { getMyProfile } from "@/lib/data/auth";
import { getSeasonRecap } from "@/lib/data/recap";
import { normalizeSeason } from "@/lib/season";
import { RecapMyCard } from "@/components/stats/recap-my-card";

const AWARD_ICON: Record<string, string> = { 득점왕: "⚽", 도움왕: "🅰️", 출석왕: "🗓️", 공격P: "🔥" };

export default async function SeasonRecapPage({ searchParams }: { searchParams: Promise<{ season?: string }> }) {
  const sp = await searchParams;
  const season = normalizeSeason(sp.season ? parseInt(sp.season, 10) : undefined);
  const profile = await getMyProfile();
  const recap = await getSeasonRecap(season, (profile?.member_id as string | null) ?? null);
  const { team } = recap;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link href={`/stats?season=${season}`} className="flex min-h-11 items-center gap-2">
          <ArrowLeft size={20} className="text-muted" aria-hidden />
          <h1 className="text-[15px] font-medium">{season} 시즌 결산</h1>
        </Link>
        <span className="text-[12px] text-subtle">{recap.asOf}</span>
      </div>

      <section className="hero-card px-[22px] py-[20px]" aria-label="팀 시즌 성적">
        <div className="relative flex items-center justify-between">
          <span className="text-[12px] font-bold" style={{ color: "var(--sdn-hero-accent)" }}>팀 시즌 성적</span>
          <span className="text-[11.5px]" style={{ color: "var(--sdn-on-hero-sub)" }}>정규 매치 {team.count}경기</span>
        </div>
        <div className="relative mt-4 flex items-end gap-4">
          <div>
            <div className="text-[42px] font-extrabold leading-none tracking-[-1.5px] tabular-nums" style={{ color: "var(--sdn-hero-num)" }}>
              {team.winRate}<span className="text-[22px]">%</span>
            </div>
            <div className="mt-1.5 text-[11.5px]" style={{ color: "var(--sdn-on-hero-sub)" }}>승률 · 득실 {team.gf}:{team.ga}</div>
          </div>
          <div className="flex flex-1 justify-end gap-1.5">
            {([["승", team.win], ["무", team.draw], ["패", team.loss]] as const).map(([label, value]) => (
              <div key={label} className="w-12 rounded-[13px] py-2 text-center" style={{ background: "var(--sdn-hero-chip)" }}>
                <div className="text-[17px] font-extrabold text-white tabular-nums">{value}</div>
                <div className="mt-0.5 text-[10.5px]" style={{ color: "var(--sdn-on-hero-sub)" }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {recap.me && <RecapMyCard me={recap.me} season={season} />}

      {recap.hasSelfMatches && <p className="-mb-1 text-[11px] text-subtle">득점·도움은 정규 매치 기준 · 출석은 자체전 포함</p>}
      <section aria-label="부문별 1위" className="grid grid-cols-2 gap-2.5">
        {recap.awards.map((a) => (
          <div key={a.label} className="rounded-2xl border border-line bg-card p-3 soft-card">
            <div className="text-[11px] font-bold text-muted">{AWARD_ICON[a.label]} {a.label}</div>
            {a.names.length ? <>
              <div className="mt-1.5 truncate text-[16px] font-extrabold">{a.names.length > 2 ? `${a.names[0]} 외 ${a.names.length - 1}명` : a.names.join(" · ")}</div>
              <div className="text-[12px] font-extrabold text-accent">{a.value}{a.unit}</div>
            </> : <div className="mt-1.5 text-[13px] text-subtle">기록 없음</div>}
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-line bg-card p-4 soft-card" aria-labelledby="recap-highlights">
        <h2 id="recap-highlights" className="text-[13px] font-bold text-muted">시즌 하이라이트</h2>
        <dl className="mt-2 space-y-1.5 text-[13px]">
          {recap.highlights.map((h) => (
            <div key={h.label} className="flex justify-between gap-3">
              <dt className="text-muted">{h.label}</dt>
              <dd className="text-right font-bold">{h.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Link href={`/stats?season=${season}`} className="flex min-h-12 items-center justify-center gap-1 rounded-xl bg-tint text-[13px] font-bold text-accent">
        전체 순위 보기 <ChevronRight size={15} aria-hidden />
      </Link>
    </div>
  );
}
