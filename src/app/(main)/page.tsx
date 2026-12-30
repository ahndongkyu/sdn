import { Suspense } from "react";
import Link from "next/link";
import { Trophy, ChevronRight, Calendar, MapPin, Cloud, CloudFog, CloudLightning, CloudRain, CloudSun, MoonStar, Snowflake, Sun } from "lucide-react";
import { getAttendanceSummary, getMatches, getMyAttendanceRaw, getTeamStats, isPast } from "@/lib/data/matches";
import { getMemberStat } from "@/lib/data/stats";
import { getFormation } from "@/lib/data/formations";
import { UniformLabel } from "@/components/match/uniform-label";
import { hasAnyAssignment, myQuarters } from "@/lib/formation-layout";
import { getMyProfile } from "@/lib/data/auth";
import { getNotifications } from "@/lib/data/notifications";
import { getMatchWeather } from "@/lib/weather";
import { formatDateKo, dday, matchCode } from "@/lib/format";
import { NextMatchActions, type NextLineup } from "@/components/match/next-match-actions";
import { CHIP } from "@/components/match/chip";
import { PlaceCopy } from "@/components/match/place-copy";
import { BellButton } from "@/components/layout/bell-button";
import { Card } from "@/components/ui/card";
import { ResultBadge } from "@/components/ui/badge";
import { SectionHeader } from "@/components/ui/section-header";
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
  const last = matches.filter((match) => isPast(match) && match.status !== "cancelled")[0] ?? null;

  const [myStatus, nextFormation, nextSummary] = await Promise.all([
    next && myMemberId ? getMyAttendanceRaw(next.id, myMemberId) : Promise.resolve(null),
    next ? getFormation(next.id) : Promise.resolve(null),
    next ? getAttendanceSummary(next.id) : Promise.resolve(null),
  ]);
  // 라인업 칸: 아직 없음 / 나왔음(참석자는 내 출전 쿼터까지)
  const lineup: NextLineup = !next || !hasAnyAssignment(nextFormation)
    ? { ready: false }
    : myStatus === "going" && myMemberId
      ? { ready: true, ...myQuarters(nextFormation, myMemberId, next.type === "self") }
      : { ready: true, team: null, quarters: null };
  const nextDday = next ? (dday(next.match_date) === "D-DAY" ? "오늘" : dday(next.match_date)) : "";
  const nextWhen = next ? `${Number(next.match_date.slice(5, 7))}월 ${Number(next.match_date.slice(8, 10))}일 ${formatDateKo(next.match_date).weekday}요일 · ${next.match_time ?? "시간 미정"}` : "";
  const diff = team.gf - team.ga;


  return (
    <div className="flex flex-col gap-3">
      {/* 브랜드 헤더 */}
      <div className="flex min-h-11 items-center justify-between">
        <span className="brand-mark h-7 w-[78px]" role="img" aria-label="SDN FC" />
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-body-sm text-muted">{member?.name ?? "회원"}님</span>
          <BellButton latestAt={latestNotifAt} />
        </div>
      </div>

      {/* 다음 경기 — 위: 남색 헤더(남은 날·일시·상대), 아래: 장소·날씨·유니폼 칩 + 투표 + 라인업 */}
      {next ? (
        <section aria-label="다음 경기" className="overflow-hidden rounded-3xl border border-line bg-card soft-card">
          <Link href={`/matches/${next.id}`} className="next-hero block p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-display font-extrabold leading-none text-onpanel">{nextDday}</div>
                <div className="mt-2 text-body-sm text-onpanelmuted">{nextWhen}</div>
              </div>
              <span className="shrink-0 text-caption font-bold text-onpanelmuted">{matchCode(matches, next)}</span>
            </div>
            <div className="mt-4 flex items-center gap-3">
              {next.type === "self" ? (
                <>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-team-a text-badge font-extrabold text-white ring-1 ring-white/30">A</span>
                  <span className="text-caption font-extrabold text-onpanelmuted">VS</span>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-team-b-fill text-badge font-extrabold text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.6)]">B</span>
                </>
              ) : (
                <>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-badge font-extrabold text-panel">SDN</span>
                  <span className="text-caption font-extrabold text-onpanelmuted">VS</span>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-panel-soft text-badge font-extrabold text-onpanel">{next.opponent.slice(0, 2)}</span>
                </>
              )}
              <span className="ml-1 min-w-0 flex-1 break-keep text-title-2 font-bold text-onpanel [overflow-wrap:anywhere]">{next.type === "self" ? "자체전" : next.opponent}</span>
              <ChevronRight size={20} className="shrink-0 text-onpanelmuted" aria-hidden />
            </div>
          </Link>
          <div className="p-5 pt-4">
            <div className="flex flex-wrap gap-2">
              {next.place_address
                ? <PlaceCopy place={next.place ?? next.place_address} address={next.place_address} />
                : <span className={CHIP}><MapPin size={14} className="shrink-0 text-muted" aria-hidden /><span className="truncate">{next.place ?? "장소 미정"}</span></span>}
              <Suspense fallback={null}>
                <WeatherChip date={next.match_date} time={next.match_time} lat={next.place_lat} lng={next.place_lng} />
              </Suspense>
              {next.uniform && <span className={CHIP}><UniformLabel uniform={next.uniform} /></span>}
            </div>
            <NextMatchActions matchId={next.id} current={myStatus} lineup={lineup} summary={nextSummary!} canVote={!!myMemberId && next.status !== "cancelled"} />
          </div>
        </section>
      ) : (
        <Card className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sunken text-muted"><Calendar size={20} aria-hidden /></span>
          <div>
            <div className="text-body font-bold text-fg">예정된 경기가 없어요</div>
            <div className="text-caption text-muted">운영진이 경기를 등록하면 여기 표시돼요</div>
          </div>
        </Card>
      )}

      {/* 지난 경기 — 한 줄 */}
      {last && (
        <Card as={Link} href={`/matches/${last.id}`} className="flex items-center gap-3 py-3" aria-label="지난 경기 기록">
          <ResultBadge scoreFor={last.score_for} scoreAgainst={last.score_against} selfMatch={last.type === "self"} short />
          <span className="min-w-0 flex-1 truncate text-body font-bold text-fg">
            {last.type === "self" ? "자체전" : `vs ${last.opponent}`}
            <span className="ml-2 text-caption font-medium text-muted">{formatDateKo(last.match_date).short}</span>
          </span>
          <span className="text-title-3 font-extrabold tabular-nums text-fg">{last.score_for ?? "-"} : {last.score_against ?? "-"}</span>
          <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
        </Card>
      )}

      {/* 시즌 — 묶음 사이 24 (gap 12 + mt 12) */}
      <div className="mt-1">
        <SectionHeader title={`${season} 시즌${seasonClosed ? " · 마감" : ""}`} href={`/stats?season=${season}`} action="전체 기록" />
      </div>
      <section className="hero-card flex items-center justify-between gap-4 p-5" aria-label="팀 시즌 성적">
        <div className="relative">
          <div className="text-caption text-onpanelmuted">팀 승률</div>
          <div className="text-display font-extrabold tabular-nums" style={{ color: "var(--sdn-hero-num)" }}>{team.winRate}%</div>
        </div>
        <div className="relative text-right">
          <div className="text-title-3 font-bold tabular-nums text-onpanel">{team.win}승 {team.draw}무 {team.loss}패</div>
          <div className="text-caption tabular-nums text-onpanelmuted">{team.count}경기 · 득실 {diff >= 0 ? "+" : ""}{diff}</div>
        </div>
      </section>

      {/* 내 기록 — 회원 계정 연결 시에만 */}
      {myStat && (
        <Card as={Link} href={`/stats?season=${season}`} aria-label="내 시즌 기록">
          <div className="text-caption text-muted">내 기록</div>
          <div className="mt-2 grid grid-cols-4 text-center">
            <PersonalStat value={myStat.games} label="경기" />
            <PersonalStat value={myStat.goals} label="골" />
            <PersonalStat value={myStat.assists} label="도움" />
            <PersonalStat value={`${myStat.attendRate}%`} label="출석" />
          </div>
        </Card>
      )}

      {/* 시즌 결산 (12·1월) */}
      {showRecap && (
        <Card as={Link} href={`/stats/recap?season=${recapSeason}`} className="flex items-center gap-3 py-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tint text-accent"><Trophy size={20} aria-hidden /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-body font-bold text-fg">{recapSeason} 시즌 결산</span>
            <span className="block text-caption text-muted">득점왕·출석왕과 내 시즌 카드</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
        </Card>
      )}
    </div>
  );
}

function PersonalStat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="min-w-0">
      <div className="text-title-2 font-extrabold tabular-nums text-fg">{value}</div>
      <div className="text-caption text-muted">{label}</div>
    </div>
  );
}

// 날씨: 외부 API라 스트리밍. 기온만, 비 올 확률은 30% 이상일 때만. 예보가 없으면(먼 날짜) 표시하지 않는다.
async function WeatherChip({ date, time, lat, lng }: { date: string; time: string | null; lat: number | null; lng: number | null }) {
  const weather = await getMatchWeather(date, time, lat ?? undefined, lng ?? undefined);
  if (!weather) return null;
  return (
    <span className={`${CHIP} tabular-nums`}>
      <WeatherIcon code={weather.code} hour={weather.hour} />
      <span>{weather.temp}°{weather.precip >= 30 && ` · 비 ${weather.precip}%`}</span>
    </span>
  );
}

function WeatherIcon({ code, hour }: { code: number; hour: number }) {
  const props = { size: 14, className: "shrink-0 text-warn", "aria-hidden": true } as const;
  if (code >= 95) return <CloudLightning {...props} />;
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return <CloudRain {...props} />;
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return <Snowflake {...props} />;
  if (code === 45 || code === 48) return <CloudFog {...props} />;
  if (code === 1 || code === 2) return <CloudSun {...props} />;
  if (code === 3) return <Cloud {...props} />;
  return hour >= 19 || hour < 6 ? <MoonStar {...props} /> : <Sun {...props} />;
}


