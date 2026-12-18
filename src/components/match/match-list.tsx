"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, ChevronDown, ChevronRight, MapPin, Shirt } from "lucide-react";
import { formatDateKo, dday, matchCode } from "@/lib/format";
import type { MatchRow } from "@/lib/data/matches";
import { isPast } from "@/lib/match-status";
import { Badge } from "@/components/ui/badge";
import { matchResult, type ResultTone } from "@/lib/match-result";
import { UNIFORM_SWATCH } from "@/lib/uniforms";

// 경기 일정 탭: 다음 경기 · 이후 일정 · 최근 5경기 · 지난 경기(연도별, 월 묶음). 참석 투표는 홈·경기 상세에서.
const INITIAL_VISIBLE_MONTHS = 3;

// 결과 칩: 점수와 승패를 색 하나로
const PILL: Record<ResultTone, string> = {
  win: "bg-win text-white",
  lose: "bg-lose text-white",
  draw: "bg-draw text-white",
  "team-a": "bg-team-a text-white",
  "team-b": "bg-ink text-white shadow-[inset_4px_0_0_var(--sdn-team-b)]",
};

const FORM: Record<"win" | "lose" | "draw", { label: string; className: string }> = {
  win: { label: "승", className: "bg-win" },
  lose: { label: "패", className: "bg-lose" },
  draw: { label: "무", className: "bg-draw" },
};

const titleOf = (m: MatchRow) => (m.type === "self" ? "자체전" : `vs ${m.opponent}`);
const played = (m: MatchRow) => m.status !== "cancelled" && m.score_for != null && m.score_against != null;

function updateYearQuery(year: number) {
  const url = new URL(window.location.href);
  url.searchParams.set("year", String(year));
  url.searchParams.delete("month");
  window.history.replaceState(window.history.state, "", url.toString());
}

export function MatchList({ matches, initialYear, isManager, nextHasLineup }: {
  matches: MatchRow[];
  initialYear: number;
  isManager: boolean;
  nextHasLineup: boolean;
}) {
  const [year, setYear] = useState(initialYear);
  const [visibleMonthCount, setVisibleMonthCount] = useState(INITIAL_VISIBLE_MONTHS);

  const upcoming = useMemo(
    () => matches.filter((m) => !isPast(m)).sort((a, b) => a.match_date.localeCompare(b.match_date)),
    [matches],
  );
  const completed = useMemo(
    () => matches.filter(isPast).sort((a, b) => b.match_date.localeCompare(a.match_date)),
    [matches],
  );
  const [next, ...later] = upcoming;

  // 최근 5경기 흐름 (상대가 있는 경기만)
  const form = useMemo(
    () => completed.filter((m) => m.type !== "self" && played(m)).slice(0, 5)
      .map((m) => matchResult(m.score_for, m.score_against)!.tone as "win" | "lose" | "draw"),
    [completed],
  );

  const years = useMemo(() => {
    const values = new Set(completed.map((m) => Number(m.match_date.slice(0, 4))));
    values.add(new Date().getFullYear());
    values.add(initialYear);
    return [...values].sort((a, b) => b - a);
  }, [completed, initialYear]);

  const yearMatches = useMemo(
    () => completed.filter((m) => Number(m.match_date.slice(0, 4)) === year),
    [completed, year],
  );

  // 연도 성적: 상대가 있는 경기 기준
  const record = useMemo(() => {
    const r = { games: 0, win: 0, draw: 0, lose: 0, gf: 0, ga: 0 };
    for (const m of yearMatches) {
      if (m.type === "self" || !played(m)) continue;
      r.games += 1;
      r.gf += m.score_for!;
      r.ga += m.score_against!;
      const tone = matchResult(m.score_for, m.score_against)!.tone;
      if (tone === "win") r.win += 1; else if (tone === "lose") r.lose += 1; else r.draw += 1;
    }
    return r;
  }, [yearMatches]);

  const groups = useMemo(() => {
    const result: { key: string; label: string; items: MatchRow[] }[] = [];
    for (const m of yearMatches) {
      const key = m.match_date.slice(0, 7);
      let group = result.find((g) => g.key === key);
      if (!group) {
        group = { key, label: `${Number(key.slice(5, 7))}월`, items: [] };
        result.push(group);
      }
      group.items.push(m);
    }
    return result;
  }, [yearMatches]);

  const visibleGroups = groups.slice(0, visibleMonthCount);
  const hasMore = visibleGroups.length < groups.length;

  const selectYear = (value: number) => {
    setYear(value);
    setVisibleMonthCount(INITIAL_VISIBLE_MONTHS);
    updateYearQuery(value);
  };

  return (
    <div className="space-y-6">
      {next && <NextMatchCard match={next} code={matchCode(matches, next)} hasLineup={nextHasLineup} />}

      {later.length > 0 && (
        <section>
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-title-3 font-bold text-fg">이후 일정</h2>
            <span className="text-caption text-muted">{later.length}경기</span>
          </div>
          <div className="divide-y divide-divider overflow-hidden rounded-2xl border border-line bg-card soft-card">
            {later.map((m) => <UpcomingRow key={m.id} match={m} />)}
          </div>
        </section>
      )}

      {form.length > 0 && (
        <section>
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-title-3 font-bold text-fg">최근 {form.length}경기</h2>
            <span className="text-caption text-muted">최근 → 과거</span>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border border-line bg-card p-4 soft-card">
            {form.map((tone, i) => (
              <span key={i} className={`flex size-8 items-center justify-center rounded-lg text-caption font-bold text-white ${FORM[tone].className}`}>
                {FORM[tone].label}
              </span>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-title-3 font-bold text-fg">지난 경기</h2>
        <div className="flex items-center gap-3">
          <label className="relative">
            <span className="sr-only">연도 선택</span>
            <select
              value={year}
              onChange={(e) => selectYear(Number(e.target.value))}
              className="min-h-11 appearance-none rounded-xl border border-line bg-card pl-4 pr-9 text-body font-bold text-fg"
            >
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          </label>
          {record.games > 0 && (
            <div className="min-w-0 text-body-sm text-muted">
              <span className="font-bold text-fg">{record.games}경기</span>
              {" · "}<span className="font-bold text-win-tx">{record.win}승</span> {record.draw}무 <span className="font-bold text-lose-tx">{record.lose}패</span>
              <div className="text-caption">득 {record.gf} · 실 {record.ga}</div>
            </div>
          )}
        </div>

        {visibleGroups.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-line bg-card px-4 py-10 text-center text-body-sm text-muted">
            {year}년에 지난 경기가 없어요.
          </div>
        ) : (
          <div className="mt-2 space-y-4">
            {visibleGroups.map((group) => (
              <section key={group.key}>
                <div className="mb-2 mt-2 flex items-baseline justify-between px-1">
                  <h3 className="text-body-sm font-bold text-muted">{group.label}</h3>
                  <span className="text-caption text-muted">{group.items.length}경기</span>
                </div>
                <div className="divide-y divide-divider overflow-hidden rounded-2xl border border-line bg-card soft-card">
                  {group.items.map((m) => <PastRow key={m.id} match={m} isManager={isManager} />)}
                </div>
              </section>
            ))}
          </div>
        )}

        {hasMore && (
          <button
            type="button"
            onClick={() => setVisibleMonthCount((count) => count + INITIAL_VISIBLE_MONTHS)}
            className="mt-3 flex min-h-11 w-full items-center justify-center gap-1 rounded-xl border border-line bg-card text-body-sm font-bold text-copy"
          >
            이전 경기 더보기 <ChevronDown size={16} aria-hidden />
          </button>
        )}
      </section>
    </div>
  );
}

function daysLeft(iso: string) {
  const d = dday(iso);
  return d === "D-DAY" ? null : Number(d.replace("D-", ""));
}

function NextMatchCard({ match: m, code, hasLineup }: { match: MatchRow; code: string; hasLineup: boolean }) {
  const date = formatDateKo(m.match_date);
  const left = daysLeft(m.match_date);
  const swatch = m.uniform ? UNIFORM_SWATCH[m.uniform] : null;

  return (
    <section className="rounded-3xl border border-line bg-card p-5 soft-card">
      <Link href={`/matches/${m.id}`} className="block">
        <div className="flex items-center justify-between gap-3">
          <span className="text-caption font-bold text-muted">다음 경기 · {code}</span>
          {left === null
            ? <span className="text-title-3 font-extrabold text-accent-strong">오늘</span>
            : <span className="flex items-baseline gap-1"><span className="text-title-1 font-extrabold tabular-nums text-fg">{left}</span><span className="text-caption font-bold text-muted">일 남음</span></span>}
        </div>
        <div className="mt-2 flex items-center gap-1 text-title-2 font-bold text-fg">
          <span className="truncate">{titleOf(m)}</span>
          <ChevronRight size={20} className="shrink-0 text-faint" aria-hidden />
        </div>
        <dl className="mt-3 space-y-2 text-body text-copy">
          <div className="flex items-center gap-2">
            <dt className="sr-only">일시</dt><Calendar size={16} className="shrink-0 text-muted" aria-hidden />
            <dd>{Number(m.match_date.slice(5, 7))}월 {Number(m.match_date.slice(8, 10))}일 {date.weekday}요일 · {m.match_time ?? "시간 미정"}</dd>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <dt className="sr-only">장소</dt><MapPin size={16} className="shrink-0 text-muted" aria-hidden />
            <dd className="truncate">{m.place ?? "장소 미정"}</dd>
          </div>
          {m.uniform && (
            <div className="flex items-center gap-2">
              <dt className="sr-only">유니폼</dt><Shirt size={16} className="shrink-0 text-muted" aria-hidden />
              <dd className="flex items-center gap-2">
                {swatch && <span aria-hidden className="size-3 rounded-full border border-line" style={{ background: swatch }} />}
                {m.uniform} 유니폼
              </dd>
            </div>
          )}
        </dl>
      </Link>
      {hasLineup && (
        <Link href={`/matches/${m.id}/formation`} className="mt-4 flex min-h-11 items-center justify-center gap-1 rounded-xl bg-sunken text-body-sm font-bold text-fg">
          라인업 보기 <ChevronRight size={16} aria-hidden />
        </Link>
      )}
    </section>
  );
}

function UpcomingRow({ match: m }: { match: MatchRow }) {
  const date = formatDateKo(m.match_date);
  const when = [date.weekday, m.match_time].filter(Boolean).join(" ");
  const where = m.place ?? null;
  const sub = !m.match_time && !where ? `${date.weekday} · 시간·장소 미정` : `${when} · ${where ?? "장소 미정"}`;
  return (
    <Link href={`/matches/${m.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3">
      <div className="w-8 shrink-0 text-center">
        <div className="text-title-3 font-extrabold tabular-nums text-fg">{Number(m.match_date.slice(8, 10))}</div>
        <div className="text-caption text-muted">{Number(m.match_date.slice(5, 7))}월</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-body font-bold text-fg">{titleOf(m)}</div>
        <div className="truncate text-caption text-muted">{sub}</div>
      </div>
      <Badge tone="neutral">{dday(m.match_date)}</Badge>
    </Link>
  );
}

function PastRow({ match: m, isManager }: { match: MatchRow; isManager: boolean }) {
  const date = formatDateKo(m.match_date);
  const cancelled = m.status === "cancelled";
  const self = m.type === "self";
  const result = matchResult(m.score_for, m.score_against, self);
  const sub = [m.place ?? "장소 미정", cancelled && m.cancel_reason, self && result && result.tone !== "draw" && result.label].filter(Boolean).join(" · ");
  const needsRecord = !cancelled && !result;

  return (
    <Link
      href={needsRecord && isManager ? `/admin/matches/${m.id}/result` : `/matches/${m.id}`}
      className="flex min-h-16 items-center gap-3 px-4 py-3"
    >
      <div className="w-8 shrink-0 text-center">
        <div className={`text-title-3 font-extrabold tabular-nums ${cancelled ? "text-muted" : "text-fg"}`}>{Number(m.match_date.slice(8, 10))}</div>
        <div className="text-caption text-muted">{date.weekday}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className={`truncate text-body font-bold ${cancelled ? "text-muted" : "text-fg"}`}>{titleOf(m)}</div>
        <div className="truncate text-caption text-muted">{sub}</div>
      </div>
      {cancelled ? (
        <span className="inline-flex h-7 min-w-14 items-center justify-center rounded-lg bg-sunken px-3 text-caption font-bold text-muted">취소</span>
      ) : result ? (
        <span className={`inline-flex h-7 min-w-14 items-center justify-center rounded-lg px-3 text-body-sm font-extrabold tabular-nums ${PILL[result.tone]}`}>
          {m.score_for} : {m.score_against}
        </span>
      ) : isManager ? (
        <span className="inline-flex h-7 items-center justify-center rounded-lg bg-warn/15 px-3 text-caption font-bold text-warn">기록 필요</span>
      ) : (
        <span className="inline-flex h-7 items-center justify-center rounded-lg bg-sunken px-3 text-caption font-bold text-muted">기록 전</span>
      )}
    </Link>
  );
}
