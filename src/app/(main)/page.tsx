import { Suspense } from "react";
import Link from "next/link";
import { Trophy, ChevronRight, Calendar, MapPin, Cloud, CloudFog, CloudLightning, CloudRain, CloudSun, MoonStar, Snowflake, Sun, Droplet, Wind, Play, ClipboardList } from "lucide-react";
import { getAttendanceSummary, getMatches, getMyAttendanceRaw, getTeamStats, isPast } from "@/lib/data/matches";
import { getMemberStat } from "@/lib/data/stats";
import { getFormation } from "@/lib/data/formations";
import { getMyProfile } from "@/lib/data/auth";
import { getNotifications } from "@/lib/data/notifications";
import { getMatchWeather } from "@/lib/weather";
import { formatDateKo, dday, matchCode, regionLabel } from "@/lib/format";
import { NextMatchActions } from "@/components/match/next-match-actions";
import { VideoButton } from "@/components/match/video-button";
import { PlaceCopy } from "@/components/match/place-copy";
import { MatchCode } from "@/components/match/match-code";
import { BellButton } from "@/components/layout/bell-button";
import { todayInSeoul } from "@/lib/date";
import { SEASON_START } from "@/lib/season";

export default async function HomePage() {
  const [matches, profile, notifs] = await Promise.all([getMatches(), getMyProfile(), getNotifications()]);
  const member = profile?.members as { name?: string } | null;
  const myMemberId = (profile?.member_id as string | null) ?? null;
  const latestNotifAt = notifs[0]?.at ?? null;

  // 새해 첫 경기 결과가 나오기 전까지는 지난 시즌 성적을 "마감"으로 보여준다.
  const today = todayInSeoul();
  const thisYear = Number(today.slice(0, 4));
  const hasResult = (year: number) => matches.some((m) => m.match_date.startsWith(`${year}-`) && m.status !== "cancelled" && m.score_for !== null);
  const season = !hasResult(thisYear) && thisYear - 1 >= SEASON_START ? thisYear - 1 : thisYear;
  const seasonClosed = season < thisYear;
  // 시즌 결산 배너: 12월(올해 시즌)과 1월(지난 시즌)
  const month = Number(today.slice(5, 7));
  const recapSeason = month === 12 ? thisYear : month === 1 ? thisYear - 1 : null;
  const showRecap = recapSeason !== null && recapSeason >= SEASON_START && hasResult(recapSeason);
  const [team, myStat] = await Promise.all([getTeamStats(season), myMemberId ? getMemberStat(myMemberId, season) : Promise.resolve(null)]);

  const upcoming = matches.filter((m) => !isPast(m)).sort((a, b) => a.match_date.localeCompare(b.match_date));
  const next = upcoming[0] ?? null;
  const nextCode = next ? matchCode(matches, next) : null;
  const last = matches.filter((match) => isPast(match) && match.status !== "cancelled")[0] ?? null;

  // 날씨는 외부 API라 Suspense로 분리 스트리밍 (홈 렌더를 막지 않음)
  const [myStatus, nextFormation, nextSummary] = await Promise.all([
    next && myMemberId ? getMyAttendanceRaw(next.id, myMemberId) : Promise.resolve(null),
    next ? getFormation(next.id) : Promise.resolve(null),
    next ? getAttendanceSummary(next.id) : Promise.resolve(null),
  ]);
  const hasLineup = !!nextFormation;
  const diff = team.gf - team.ga;

  return (
    <div className="space-y-4">
      {/* 브랜드 헤더 */}
      <div className="flex items-center justify-between pb-1 pt-1">
        <span className="brand-mark h-7 w-[78px]" role="img" aria-label="SDN FC" />
        <div className="flex items-center gap-3">
          <span className="text-[13px] text-subtle">{member?.name ?? "회원"}님</span>
          <BellButton latestAt={latestNotifAt} />
        </div>
      </div>

      {showRecap && (
        <Link href={`/stats/recap?season=${recapSeason}`} className="flex items-center gap-3 rounded-[18px] border border-line px-3.5 py-3.5 soft-card" style={{ background: "linear-gradient(120deg, var(--sdn-blue-tint), var(--sdn-surface))" }}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-accent text-white"><Trophy size={20} aria-hidden /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-extrabold text-fg">{recapSeason} 시즌 결산</span>
            <span className="mt-0.5 block text-[12px] text-subtle">득점왕·출석왕과 내 시즌 카드 보기</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-subtle" aria-hidden />
        </Link>
      )}

      {/* 팀 시즌 성적 — 히어로 */}
      <section className="hero-card px-[22px] py-[20px]">
        <div className="relative flex items-center justify-between">
          <span className="text-[12px] font-bold tracking-[0.2px]" style={{ color: "var(--sdn-hero-accent)" }}>팀 시즌 성적</span>
          <span className="text-[11.5px]" style={{ color: "var(--sdn-on-hero-sub)" }}>{season} · 총 {team.count}경기{seasonClosed && " · 마감"}</span>
        </div>
        <div className="relative mt-4 flex items-end gap-4">
          <div>
            <div className="text-[42px] font-extrabold leading-none tracking-[-1.5px] tabular-nums" style={{ color: "var(--sdn-hero-num)" }}>
              {team.winRate}<span className="text-[22px]">%</span>
            </div>
            <div className="mt-1.5 text-[11.5px]" style={{ color: "var(--sdn-on-hero-sub)" }}>승률</div>
          </div>
          <div className="flex flex-1 justify-end gap-1.5">
            <Pill label="승" value={team.win} />
            <Pill label="무" value={team.draw} />
            <Pill label="패" value={team.loss} />
          </div>
        </div>
        <div className="relative my-[15px] h-px" style={{ background: "var(--sdn-hero-line)" }} />
        <div className="relative flex justify-between text-center">
          <HeroStat value={team.gf} label="총 득점" />
          <div className="w-px" style={{ background: "var(--sdn-hero-line)" }} />
          <HeroStat value={team.ga} label="총 실점" />
          <div className="w-px" style={{ background: "var(--sdn-hero-line)" }} />
          <HeroStat value={`${diff >= 0 ? "+" : ""}${diff}`} label="득실차" accent />
        </div>
      </section>

      {/* 내 기록 — 회원 계정 연결 시에만 노출 */}
      {myStat && (
        <Link href={`/stats?season=${season}`} className="relative block overflow-hidden rounded-[18px] border border-borderblue bg-card px-3.5 py-3.5 soft-card">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-accent" aria-hidden />
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[13px] font-extrabold text-fg">내 기록</span>
            <span className="text-[10.5px] font-medium text-subtle">{season} 시즌{seasonClosed && " · 마감"}</span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            <PersonalStat value={myStat.games} label="경기" />
            <PersonalStat value={myStat.goals} label="득점" />
            <PersonalStat value={myStat.assists} label="도움" />
            <PersonalStat value={`${myStat.attendRate}%`} label="출석" accent />
          </div>
        </Link>
      )}

      {/* 다음 경기 */}
      {next ? (
        <section className="rounded-[20px] border border-line bg-card p-4 soft-card">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] font-bold text-subtle">다음 경기</span>
              <MatchCode>{nextCode}</MatchCode>
            </div>
            <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-white btn-glow">{dday(next.match_date)}</span>
          </div>
          <Link href={`/matches/${next.id}`} className={`block ${next.place_address || next.place ? "" : "mb-3.5"}`}>
            <div className="mb-3 flex items-center justify-center gap-4">
              <Crest label="우리팀" badge="SDN" />
              <span className="text-[15px] text-muted">VS</span>
              <Crest label={next.opponent} badge={next.opponent.slice(0, 2)} opp />
            </div>
            <div className="text-center text-[13px] text-muted">
              <Calendar size={14} className="mr-1 inline align-[-2px] text-subtle" />
              {formatDateKo(next.match_date).full} {next.match_time ?? ""}
            </div>
          </Link>
          {(next.place_address || next.place) && (
            <div className="mb-3.5 mt-1.5 text-center text-[13px] text-muted">
              {next.place_address ? (
                <div className="flex justify-center"><PlaceCopy place={next.place ?? next.place_address} address={next.place_address} /></div>
              ) : (
                <div><MapPin size={14} className="mr-1 inline align-[-2px] text-subtle" /> {next.place}</div>
              )}
            </div>
          )}
          <NextMatchActions matchId={next.id} current={myStatus} hasLineup={hasLineup} summary={nextSummary!} canVote={!!myMemberId && next.status !== "cancelled"} />
        </section>
      ) : (
        <section className="flex items-center gap-3.5 rounded-[20px] border border-dashed bg-card px-[18px] py-4" style={{ borderColor: "var(--sdn-dash)" }}>
          <span className="flex h-11 w-11 items-center justify-center rounded-[14px]" style={{ background: "color-mix(in srgb, var(--sdn-pink) 20%, transparent)" }}>
            <Calendar size={20} style={{ color: "var(--sdn-pink)" }} />
          </span>
          <div>
            <div className="text-[14px] font-bold text-fg">예정된 경기가 없어요</div>
            <div className="mt-0.5 text-[12px] text-subtle">운영진이 경기를 등록하면 여기 표시됩니다</div>
          </div>
        </section>
      )}

      {/* 경기 날씨 (외부 API — 스트리밍) */}
      {next && (
        <Suspense fallback={<WeatherSkeleton region={regionLabel(next.place_address)} />}>
          <WeatherCard date={next.match_date} time={next.match_time} lat={next.place_lat} lng={next.place_lng} region={regionLabel(next.place_address)} />
        </Suspense>
      )}

      {/* 지난 경기 */}
      {last && (
        <section className="rounded-[20px] border border-line bg-card p-3.5 soft-card">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[12.5px] font-bold text-subtle">지난 경기</span>
            <LastBadge f={last.score_for} a={last.score_against} self={last.type === "self"} />
          </div>
          <div className="mb-3 flex items-start justify-center gap-5">
            <Crest label={last.type === "self" ? "A팀" : "SDN"} badge={last.type === "self" ? "A" : "SDN"} small />
            <span className="flex h-[46px] items-center text-[32px] font-extrabold leading-none tracking-[1px] text-fg tabular-nums">{last.score_for ?? "-"} : {last.score_against ?? "-"}</span>
            <Crest label={last.type === "self" ? "B팀" : last.opponent} badge={last.type === "self" ? "B" : last.opponent.slice(0, 2)} opp small />
          </div>
          <div className="flex gap-2">
            {last.youtube_url ? (
              <VideoButton url={last.youtube_url} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-ink py-2.5 text-[13px] font-medium text-white">
                <Play size={15} className="text-red" fill="currentColor" /> 경기 영상
              </VideoButton>
            ) : (
              <span className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-sunken py-2.5 text-[13px] text-faint" aria-disabled="true">
                <Play size={15} /> 영상 준비중
              </span>
            )}
            <Link href={`/matches/${last.id}`} className="flex flex-1 items-center justify-center gap-1.5 rounded-[14px] bg-tint py-3 text-[13px] font-bold text-accent">
              <ClipboardList size={15} /> 경기 기록
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

function Pill({ label, value }: { label: string; value: number }) {
  return (
    <div className="w-12 rounded-[13px] py-2 text-center" style={{ background: "var(--sdn-hero-chip)" }}>
      <div className="text-[17px] font-extrabold text-white tabular-nums">{value}</div>
      <div className="mt-0.5 text-[10.5px]" style={{ color: "var(--sdn-on-hero-sub)" }}>{label}</div>
    </div>
  );
}
function HeroStat({ value, label, accent }: { value: string | number; label: string; accent?: boolean }) {
  return (
    <div className="flex-1">
      <div className="text-[19px] font-extrabold tabular-nums" style={{ color: accent ? "var(--sdn-pink)" : "#fff" }}>{value}</div>
      <div className="mt-0.5 text-[11px]" style={{ color: "var(--sdn-on-hero-sub)" }}>{label}</div>
    </div>
  );
}
function PersonalStat({ value, label, accent }: { value: string | number; label: string; accent?: boolean }) {
  return (
    <div className={`min-w-0 rounded-[11px] px-1 py-2 text-center ${accent ? "bg-tint" : "bg-sunken/70"}`}>
      <div className={`text-[18px] font-extrabold leading-none tabular-nums ${accent ? "text-accent" : "text-fg"}`}>{value}</div>
      <div className={`mt-1.5 text-[10px] font-medium ${accent ? "text-accent" : "text-subtle"}`}>{label}</div>
    </div>
  );
}
function Crest({ label, badge, opp, small }: { label: string; badge: string; opp?: boolean; small?: boolean }) {
  const size = small ? "h-[46px] w-[46px]" : "h-[46px] w-[46px]";
  return (
    <div className="text-center">
      <div
        className={`mx-auto mb-2 flex ${size} items-center justify-center rounded-[14px] text-[11.5px] font-bold ${opp ? "text-muted" : "text-white"}`}
        style={opp ? { background: "var(--sdn-surface-2)" } : { background: "linear-gradient(150deg, var(--sdn-blue), #14213d)" }}
      >
        {badge}
      </div>
      <div className={`max-w-[70px] truncate text-[12px] font-bold ${opp ? "text-muted" : "text-fg"}`}>{label}</div>
    </div>
  );
}
function WeatherShell({ date, time, region, children }: { date?: string; time?: string | null; region: string | null; children: React.ReactNode }) {
  return (
    <section className="rounded-[20px] border border-line bg-card p-3.5 soft-card">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[13px] text-muted"><Cloud size={15} className="mr-1 inline align-[-2px]" /> {region ?? "경기 날씨"}</span>
        {date && <span className="text-[11px] text-subtle">{formatDateKo(date).short} {time ?? ""}</span>}
      </div>
      {children}
    </section>
  );
}

async function WeatherCard({ date, time, lat, lng, region }: { date: string; time: string | null; lat: number | null; lng: number | null; region: string | null }) {
  const weather = await getMatchWeather(date, time, lat ?? undefined, lng ?? undefined);
  return (
    <WeatherShell date={date} time={time} region={region}>
      {weather ? (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <WeatherIcon code={weather.code} hour={weather.hour} />
            <div>
              <div className="text-[28px] font-bold leading-none text-fg">{weather.temp}°</div>
              <div className="mt-1 text-xs text-muted">체감 {weather.feels}°</div>
            </div>
          </div>
          <div className="flex gap-4 text-center">
            <WStat icon={<Droplet size={16} className="text-accent" />} v={`${weather.precip}%`} l="강수" />
            <WStat icon={<Wind size={16} className="text-muted" />} v={`${weather.wind}㎧`} l="바람" />
          </div>
        </div>
      ) : (
        <div className="py-2 text-center text-[12px] text-subtle">경기일이 가까워지면 날씨가 표시돼요</div>
      )}
    </WeatherShell>
  );
}

function WeatherIcon({ code, hour }: { code: number; hour: number }) {
  const className = "text-warn";
  if (code >= 95) return <CloudLightning size={36} className={className} />;
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return <CloudRain size={36} className={className} />;
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return <Snowflake size={34} className={className} />;
  if (code === 45 || code === 48) return <CloudFog size={36} className={className} />;
  if (code === 1 || code === 2) return <CloudSun size={36} className={className} />;
  if (code === 3) return <Cloud size={36} className={className} />;
  return hour >= 19 || hour < 6 ? <MoonStar size={36} className={className} /> : <Sun size={36} className={className} />;
}

function WeatherSkeleton({ region }: { region: string | null }) {
  return (
    <WeatherShell region={region}>
      <div className="flex animate-pulse items-center gap-3">
        <div className="h-9 w-9 rounded-full bg-sunken" />
        <div className="h-7 w-16 rounded bg-sunken" />
      </div>
    </WeatherShell>
  );
}

function WStat({ icon, v, l }: { icon: React.ReactNode; v: string; l: string }) {
  return (
    <div>
      {icon}
      <div className="mt-0.5 text-sm text-fg">{v}</div>
      <div className="text-[10px] text-subtle">{l}</div>
    </div>
  );
}
function LastBadge({ f, a, self }: { f: number | null; a: number | null; self?: boolean }) {
  if (self) {
    if (f === null || a === null) return null;
    const label = f > a ? "A팀 승" : f < a ? "B팀 승" : "무승부";
    return <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white" style={{ background: f === a ? "var(--sdn-draw)" : f > a ? "var(--sdn-team-a)" : "var(--sdn-team-b)" }}>{label}</span>;
  }
  const win = f !== null && a !== null && f > a;
  const draw = f === a;
  const label = win ? "승리" : draw ? "무승부" : "패배";
  const bg = win ? "var(--sdn-win)" : draw ? "var(--sdn-draw)" : "var(--sdn-danger)";
  return <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white" style={{ background: bg }}>{label}</span>;
}
