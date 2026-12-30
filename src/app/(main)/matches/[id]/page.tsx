import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Play, Shirt, Pencil, Calendar, MapPin, MessageCircle, ChevronRight } from "lucide-react";
import { getCancelReasonLabel, getMatch, getMatches, getMatchAttendances, getMatchGoals, isPast } from "@/lib/data/matches";
import { getMatchTalkCount } from "@/lib/data/comments";
import { getMembers } from "@/lib/data/members";
import { quarterSummary, readFormation } from "@/lib/formation-layout";
import { getFormation } from "@/lib/data/formations";
import { UniformLabel } from "@/components/match/uniform-label";
import { getGuests } from "@/lib/data/guests";
import { getMyProfile } from "@/lib/data/auth";
import { formatDateKo, matchCode } from "@/lib/format";
import { POSITION_BADGE } from "@/lib/mock";
import { DetailRsvp } from "@/components/match/rsvp-buttons";
import { VideoButton } from "@/components/match/video-button";
import { ParticipantGrid } from "@/components/match/participant-grid";
import { MatchCode } from "@/components/match/match-code";
import { Badge, ResultBadge } from "@/components/ui/badge";
import { isManagerRole } from "@/lib/roles";

export default async function MatchDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const match = await getMatch(id);
  if (!match) notFound();

  const [attendances, goals, members, profile, matches, formation] = await Promise.all([
    getMatchAttendances(id),
    getMatchGoals(id),
    getMembers(),
    getMyProfile(),
    getMatches(),
    getFormation(id),
  ]);
  const myMemberId = (profile?.member_id as string | null) ?? null;
  const role = (profile?.members as { role?: string } | null)?.role;
  const isManager = isManagerRole(role);
  const myStatus = attendances.find((a) => a.members?.id === myMemberId)?.status ?? null;
  const guests = await getGuests(id);
  const talkCount = await getMatchTalkCount(id);
  const talkActive = talkCount.hasPost || talkCount.comments > 0;
  const cancelled = match.status === "cancelled";

  const nameOf = new Map([...members.map((m) => [m.id, m.name] as const), ...guests.map(g => [`guest:${g.id}`, `${g.name} (용병)`] as const)]);
  const past = isPast(match);
  const d = formatDateKo(match.match_date);
  const code = matchCode(matches, match);

  const going = attendances.filter((a) => a.status === "going");
  const counts = {
    going: attendances.filter((a) => a.status === "going").length,
    notGoing: attendances.filter((a) => a.status === "notGoing").length,
    undecided: attendances.filter((a) => a.status === "undecided").length,
  };
  const isSelf = match.type === "self";

  // 득점 집계: 득점자별 골 수 + 도움(중복 제거) · 자책골은 별도. 자체전은 팀별로 나눈다.
  const scorerMap = new Map<string, { name: string; count: number; assists: string[]; team: "A" | "B" | null }>();
  for (const g of goals) {
    if (g.is_own_goal) continue;
    const team = isSelf ? g.team ?? "A" : null;
    const player = g.scorer_guest_id ? `guest:${g.scorer_guest_id}` : g.scorer_id ?? "?";
    const key = `${team ?? ""}:${player}`;
    const name = nameOf.get(player) ?? "득점";
    const e = scorerMap.get(key) ?? { name, count: 0, assists: [], team };
    e.count += 1;
    if (g.assist_id || g.assist_guest_id) {
      const an = nameOf.get(g.assist_guest_id ? `guest:${g.assist_guest_id}` : g.assist_id!);
      if (an && !e.assists.includes(an)) e.assists.push(an);
    }
    scorerMap.set(key, e);
  }
  const scorers = [...scorerMap.values()].sort((a, b) => b.count - a.count);
  const ownGoals = goals.filter((g) => g.is_own_goal).length;
  const scoreGroups = isSelf
    ? (["A", "B"] as const).map((team) => ({ team: `${team}팀`, scorers: scorers.filter((s) => s.team === team), own: goals.filter((g) => g.is_own_goal && (g.team ?? "A") === team).length }))
    : [{ team: "", scorers, own: ownGoals }];

  const hasResult = match.score_for !== null;
  const participantCount = going.length + guests.length;
  const self = match.type === "self";
  const board = readFormation(formation, [
    ...going.filter(a => a.members).map(a => ({ id: a.members!.id, name: a.members!.name, number: null })),
    ...guests.map(g => ({ id: `guest:${g.id}`, name: g.name, number: null })),
  ], self);
  const lineup = board.A;
  const hasFormation = [board.A, ...(self ? [board.B] : [])].some(d => [d.base, ...Object.values(d.overrides)].some(q => q.assignments.length > 0));
  // 기본이 비어 있어도 쿼터별 배치가 있으면 그 인원으로 보여준다
  const formationHint = self
    ? `A팀 ${quarterSummary(board.A)} · B팀 ${quarterSummary(board.B)}`
    : quarterSummary(lineup);
  const recordedGoals = goals.filter((g) => g.is_own_goal || g.scorer_id || g.scorer_guest_id).length;
  const expectedGoals = (match.score_for ?? 0) + (isSelf ? match.score_against ?? 0 : 0);
  const missingGoals = Math.max(0, expectedGoals - recordedGoals);
  const pendingAssists = goals.filter((g) => !g.is_own_goal && g.assist_pending).length;
  const excessGoals = Math.max(0, goals.length - expectedGoals);
  const recordHint = !hasResult ? "점수 · 득점자 · 도움" : excessGoals ? `득점 기록 ${excessGoals}골 초과 · 확인 필요` : missingGoals ? `득점자 ${missingGoals}골 미입력 · 이어서 작성` : pendingAssists ? `도움 ${pendingAssists}건 확인 필요` : "경기 기록 저장됨";
  // 지금 할 차례인 단계 (그 줄에 '다음' 표시)
  const nextStep = past || hasResult ? 3 : participantCount === 0 ? 1 : hasFormation ? 0 : 2;

  return (
    <div className="space-y-4">
      <header className="flex items-center gap-1">
        <Link href="/matches" aria-label="경기 일정으로" className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-xl text-fg"><ArrowLeft size={20} aria-hidden /></Link>
        <h1 className="min-w-0 flex-1 truncate text-title-2 font-bold text-fg">경기 상세</h1>
        {isManager && (
          <Link href={`/admin/matches/${id}/edit`} className="flex min-h-11 items-center gap-1 rounded-xl px-3 text-body-sm font-bold text-muted">
            <Pencil size={14} aria-hidden /> 수정
          </Link>
        )}
      </header>

      {/* 스코어 + 득점 기록 통합 카드 */}
      <section className="rounded-2xl border border-line bg-card soft-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-caption text-muted">{match.type === "self" ? "자체전" : "정규 매치"}</span>
            <MatchCode>{code}</MatchCode>
          </div>
          {cancelled ? <Badge tone="lose">경기 취소</Badge>
            : past && <ResultBadge scoreFor={match.score_for} scoreAgainst={match.score_against} selfMatch={isSelf} />}
        </div>

        <div className="flex items-center justify-center gap-4">
          <div className="text-center">
            <div className={`mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl text-badge font-bold ${isSelf ? "bg-team-a text-white" : "brand-logo"}`}>{isSelf ? "A" : "SDN"}</div>
            <div className="text-caption font-bold text-fg">{isSelf ? "A팀" : "SDN"}</div>
          </div>
          {past && match.score_for !== null ? (
            <div className="text-display font-extrabold text-fg tabular-nums">{match.score_for} : {match.score_against}</div>
          ) : (
            <span className="text-title-3 font-bold text-faint">VS</span>
          )}
          <div className="text-center">
            <div className={`mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl text-badge font-bold ${isSelf ? "bg-team-b-fill text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.6)]" : "bg-sunken text-muted"}`}>{isSelf ? "B" : match.opponent.slice(0, 2)}</div>
            <div className="break-keep text-caption font-bold text-muted [overflow-wrap:anywhere]">{isSelf ? "B팀" : match.opponent}</div>
          </div>
        </div>

        <div className="mt-3 text-center">
          <div className="text-body-sm text-muted"><Calendar size={13} className="mr-1 inline align-[-1px]" aria-hidden />{d.full} {match.match_time ?? ""}</div>
          {match.place && <div className="text-body-sm text-muted"><MapPin size={13} className="mr-1 inline align-[-1px]" aria-hidden />{match.place}</div>}
          {!past && <UniformLabel uniform={match.uniform} className="text-body-sm text-muted" />}
        </div>

        {cancelled && <div className="mt-3 border-t border-divider pt-3 text-center text-caption font-bold text-danger">{getCancelReasonLabel(match.cancel_reason)}</div>}

        {!cancelled && past && (scorers.length > 0 || ownGoals > 0) && (
          <div className={`mt-4 border-t border-divider pt-4 ${isSelf ? "grid grid-cols-2 gap-3" : ""}`}>
            {scoreGroups.map((group) => <div key={group.team} className="flex flex-col items-center gap-2">
            {group.team && <div className="text-caption font-bold text-muted">{group.team}</div>}
            {group.scorers.map((s, i) => (
              <div key={i} className="text-center">
                <span className="text-body-sm font-medium text-fg">{s.name}</span>{" "}
                <span className="text-body-sm align-[-1px]">{"⚽".repeat(s.count)}</span>
                {s.assists.length > 0 && (
                  <div className="text-caption text-muted">도움 {s.assists.join(" ")}</div>
                )}
              </div>
            ))}
            {group.own > 0 && (
              <div className="text-center">
                <span className="text-body-sm text-muted">자책골</span>{" "}
                <span className="text-body-sm align-[-1px]">{"⚽".repeat(group.own)}</span>
              </div>
            )}
            </div>)}
          </div>
        )}
      </section>

      {isManager && !cancelled && (
        <section className="rounded-2xl border border-line bg-card soft-card" aria-labelledby="workflow-title">
          <h2 id="workflow-title" className="px-4 pt-4 text-title-3 font-bold text-fg">{past || hasResult ? "경기 기록" : "경기 준비"}</h2>
          <ol className="mt-1">
            <WorkflowRow number={1} next={nextStep === 1} title={`참석 ${participantCount}명`} description={`본인 투표 + 운영진 등록${guests.length ? ` · 용병 ${guests.length}명` : ""}`} href={`/admin/matches/${id}/attendance`} />
            <WorkflowRow number={2} next={nextStep === 2} title={hasFormation ? "포메이션" : "포메이션 만들기"} description={hasFormation ? formationHint : "참석한 선수로 라인업을 정해요"} href={`/matches/${id}/formation`} />
            <WorkflowRow number={3} next={nextStep === 3} title={hasResult ? "경기 기록" : "경기 기록 입력"} description={recordHint} href={`/admin/matches/${id}/result`} />
          </ol>
        </section>
      )}

      {/* 예정: RSVP */}
      {!past && !cancelled && !isManager && (
        <section className="rounded-2xl border border-line bg-card soft-card p-4">
          <h2 className="text-title-3 font-bold text-fg">참석 투표</h2>
          <div className="mt-3"><DetailRsvp matchId={id} current={myStatus} /></div>
          <Link href={`/matches/${id}/attend`} className="mt-1 flex min-h-11 items-center gap-1 text-body-sm font-bold text-accent-strong">
            참석 현황 · 댓글 <ChevronRight size={14} aria-hidden />
          </Link>
        </section>
      )}

      {/* 액션 — 영상 · 포메이션 · 코멘트 */}
      <div className="flex gap-2">
        {match.youtube_url && (
          <VideoButton url={match.youtube_url} className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink text-body-sm font-bold text-white">
            <Play size={15} className="text-accent" fill="currentColor" aria-hidden /> 영상
          </VideoButton>
        )}
        {!isManager && <Link href={`/matches/${id}/formation`} className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-card text-body-sm font-bold text-copy">
          <Shirt size={16} aria-hidden /> 포메이션
        </Link>}
        <Link
          href={`/matches/${id}/comment`}
          className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border bg-card text-body-sm font-bold ${talkActive ? "talk-glow border-accent text-accent-strong" : "border-line text-copy"}`}
        >
          <MessageCircle size={16} aria-hidden /> 코멘트{talkActive && talkCount.comments > 0 ? ` ${talkCount.comments}` : ""}
        </Link>
      </div>

      {isManager && !past && !cancelled && <Link href={`/matches/${id}/attend`} className="flex min-h-11 items-center justify-center gap-1 rounded-xl border border-line bg-card text-body-sm font-bold text-copy">내 참석 투표 · 참석 현황 <ChevronRight size={16} aria-hidden /></Link>}

      {/* 참가 선수 */}
      {!cancelled && <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-title-3 font-bold text-fg">참가 선수 <span className="tabular-nums text-muted">{going.length + guests.length}</span></h2>
          {isManager ? (
            <Link href={`/admin/matches/${id}/attendance`} className="flex min-h-11 items-center gap-1 text-body-sm font-bold text-accent-strong">참석 관리<ChevronRight size={14} aria-hidden /></Link>
          ) : (
            <div className="text-caption text-muted">미정 {counts.undecided} · 불참 {counts.notGoing}</div>
          )}
        </div>
        {going.length === 0 && guests.length === 0 ? (
          <div className="rounded-2xl border border-line bg-card px-4 py-6 text-center text-body-sm text-muted">아직 참석자가 없어요.</div>
        ) : (
          <ParticipantGrid
            participants={going.filter((a) => a.members).map((a) => {
              const m = a.members!;
              const badge = POSITION_BADGE[m.position1];
              const num = m.member_numbers?.find((n) => n.uniform === match.uniform)?.number ?? m.member_numbers?.[0]?.number ?? null;
              return { id: m.id, name: m.name, number: num, badgeBg: badge.bg, badgeFg: badge.fg };
            })}
            guests={guests.map((g) => ({ id: g.id, name: g.name }))}
          />
        )}
      </div>}
    </div>
  );
}

function WorkflowRow({ number, next, title, description, href }: { number: number; next: boolean; title: string; description: string; href: string }) {
  return <li className="border-t border-divider first:border-0">
    <Link href={href} className="flex min-h-14 items-center gap-3 px-4 py-3">
      <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-body-sm font-bold ${next ? "bg-action text-white" : "bg-tint text-accent-strong"}`}>{number}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-body font-bold text-fg">{title}{next && <Badge tone="accent">다음</Badge>}</span>
        <span className="block truncate text-caption text-muted">{description}</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
    </Link>
  </li>;
}
