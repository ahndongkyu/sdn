"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, X } from "lucide-react";
import { saveMatchRecord, type GoalInput } from "@/lib/actions/results";
import { useFormDraft } from "@/lib/hooks/use-form-draft";
import { FixedFormActions } from "./fixed-form-actions";
import { DraftNotice } from "./draft-notice";
import type { GoalRow } from "@/lib/data/matches";

type Team = "A" | "B";
/** scorer: 선수 id · guest:id · own(자책골) · unknown(기존 기록, 선수 미상) / assist: "" 나중에 · none 없음 · 선수 id */
type Draft = { id?: string; scorer: string; assist: string; team?: Team };
type Mode = "scorer" | "assist" | "edit-scorer";

export function ResultEditor({ matchId, opponent, initialFor, initialAgainst, revision, initialGoals, pool, names, userId, selfMatch = false, teamOf = {}, goalRank = {} }: {
  userId: string; matchId: string; opponent: string; initialFor: number; initialAgainst: number; revision: number;
  initialGoals: GoalRow[]; pool: { id: string; name: string }[]; names: Record<string, string>;
  /** 자체전: A팀(score_for) : B팀(score_against), 양 팀 득점자를 모두 기록 */
  selfMatch?: boolean;
  /** 자체전 팀 구성 (라인업의 팀 나누기). 득점자 목록을 팀별로 좁힌다. */
  teamOf?: Record<string, Team>;
  /** 시즌 득점 수. 자주 넣는 선수가 앞에 오도록 정렬에 쓴다. */
  goalRank?: Record<string, number>;
}) {
  const router = useRouter();
  const existing: Draft[] = initialGoals.map((g) => ({ id: g.id, scorer: g.is_own_goal ? "own" : g.scorer_guest_id ? `guest:${g.scorer_guest_id}` : g.scorer_id ?? "unknown", assist: g.assist_pending ? "" : g.assist_guest_id ? `guest:${g.assist_guest_id}` : g.assist_id ?? "none", ...(selfMatch ? { team: g.team ?? "A" } : {}) }));
  // v3: 빈 자리 행 없이 입력한 골만 담는다 (점수 − 골 수 = 득점자 미입력)
  const draft = useFormDraft(`result:${userId}:${matchId}:v3`, { scoreFor: initialFor, scoreAgainst: initialAgainst, revision, rows: existing });
  const { scoreFor, scoreAgainst, rows } = draft.value;
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [team, setTeam] = useState<Team>("A");
  const [sel, setSel] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>("scorer");
  const locked = pending || !!draft.recovery;

  const teamRows = (t: Team) => rows.map((row, index) => ({ row, index })).filter(({ row }) => (row.team ?? "A") === t);
  const recorded = (t: Team) => teamRows(t).length;
  const scoreOf = (t: Team) => t === "A" ? scoreFor : scoreAgainst;
  const hasTeams = Object.keys(teamOf).length > 0;
  const nameOf = (id: string) => (names[id] ?? pool.find((p) => p.id === id)?.name ?? "기존 선수").replace(/ \(용병\)$/, "");
  const ownLabel = (t: Team) => selfMatch ? `${t === "A" ? "B" : "A"}팀 자책골` : "상대 자책골";
  // 득점자 후보: 자체전이면 그 팀 + 미배정 선수. 시즌 득점 많은 순.
  const candidates = (t: Team) => (selfMatch && hasTeams ? pool.filter((p) => !teamOf[p.id] || teamOf[p.id] === t) : pool)
    .map((p, i) => ({ ...p, i })).sort((a, b) => (goalRank[b.id] ?? 0) - (goalRank[a.id] ?? 0) || a.i - b.i);

  function setScore(t: Team, value: number, nextRows = rows) {
    draft.change({ ...draft.value, rows: nextRows, ...(t === "A" ? { scoreFor: value } : { scoreAgainst: value }) });
  }
  function done() { setSel(null); setMode("scorer"); }

  function addGoal(scorer: string) {
    const nextRows = [...rows, { scorer, assist: "", ...(selfMatch ? { team } : {}) }];
    const count = recorded(team) + 1;
    setScore(team, Math.max(scoreOf(team), count), nextRows);
    if (scorer === "own") done(); else { setSel(nextRows.length - 1); setMode("assist"); }
  }
  function patch(index: number, next: Partial<Draft>) {
    draft.change({ ...draft.value, rows: rows.map((r, i) => i === index ? { ...r, ...next } : r) });
  }
  function pickScorer(scorer: string) {
    if (mode !== "edit-scorer" || sel === null) { addGoal(scorer); return; }
    const assist = scorer === "own" || rows[sel].assist === scorer ? "" : rows[sel].assist;
    patch(sel, { scorer, assist });
    if (scorer === "own") done(); else setMode("assist");
  }
  function pickAssist(assist: string) {
    if (sel === null) return;
    patch(sel, { assist });
    done();
  }
  function removeRow(index: number) {
    if (rows[index].id && !window.confirm("저장된 득점 기록을 지울까요? 경기 기록 저장 시 반영돼요.")) return;
    const t = rows[index].team ?? "A";
    const nextRows = rows.filter((_, i) => i !== index);
    setScore(t, Math.max(recorded(t) - 1, scoreOf(t) - 1), nextRows);
    done();
  }
  function select(index: number) {
    if (sel === index) { done(); return; }
    setSel(index);
    setMode(["own", "unknown"].includes(rows[index].scorer) ? "edit-scorer" : "assist");
  }

  function save(scoreOnly: boolean) {
    setError("");
    const teams: Team[] = selfMatch ? ["A", "B"] : ["A"];
    const over = teams.find((t) => recorded(t) > scoreOf(t));
    if (!scoreOnly && over) {
      setError(`${selfMatch ? `${over}팀 ` : ""}득점 기록이 팀 점수보다 많아요. 점수를 올리거나 불필요한 득점 기록을 삭제해주세요.`); return;
    }
    const savedOf = (t: Team) => initialGoals.filter((g) => !selfMatch || (g.team ?? "A") === t).length;
    if (scoreOnly && teams.some((t) => savedOf(t) > scoreOf(t))) {
      setError("기존 득점 기록보다 점수가 작아요. 득점 기록을 정리하고 함께 저장해주세요."); return;
    }
    if (scoreOnly && !window.confirm("현재 점수만 저장할까요? 이번에 수정한 득점자·도움은 저장되지 않고, 기존 기록은 유지됩니다.")) return;
    const goals: GoalInput[] = rows.map((r) => ({
      id: r.id, scorer_id: ["own", "unknown"].includes(r.scorer) || r.scorer.startsWith("guest:") ? null : r.scorer,
      assist_id: r.scorer === "own" || !r.assist || r.assist === "none" || r.assist.startsWith("guest:") ? null : r.assist,
      scorer_guest_id: r.scorer.startsWith("guest:") ? r.scorer.slice(6) : null,
      assist_guest_id: r.assist.startsWith("guest:") ? r.assist.slice(6) : null,
      is_own_goal: r.scorer === "own", assist_pending: r.scorer !== "own" && !r.assist,
      team: selfMatch ? r.team ?? "A" : null,
    }));
    if (!scoreOnly && initialGoals.some((g) => !goals.some((row) => row.id === g.id)) &&
      !window.confirm("지운 기존 득점 기록이 저장 시 삭제됩니다. 계속할까요?")) return;
    start(async () => {
      try {
        const result = await saveMatchRecord(matchId, scoreFor, scoreAgainst, draft.value.revision, scoreOnly ? null : goals);
        if (!result.ok) { setError(result.message); return; }
        draft.clear();
        router.push(`/matches/${matchId}?toast=${encodeURIComponent(result.message)}`);
      } catch {
        setError("저장 결과를 확인하지 못했어요. 입력은 유지됩니다. 다시 시도하거나 새로고침으로 저장 상태를 확인해주세요.");
      }
    });
  }

  const current = sel !== null ? rows[sel] : null;
  const missing = scoreOf(team) - recorded(team);
  const chip = "inline-flex min-h-11 min-w-0 flex-wrap items-center justify-center gap-1 rounded-xl px-2 text-body-sm font-bold";
  const nameChip = (p: { id: string; name: string }, onPick: (id: string) => void, tone: string) => (
    <button key={p.id} type="button" onClick={() => onPick(p.id)} className={`${chip} ${tone}`}>
      <span className="min-w-0 [overflow-wrap:anywhere]">{p.name.replace(/ \(용병\)$/, "")}</span>{p.id.startsWith("guest:") && <span className="shrink-0 text-badge font-medium text-muted">용병</span>}
    </button>
  );

  return (
    <div data-match-form className="space-y-4 pb-40">
      <DraftNotice available={!!draft.recovery} restore={draft.restore} discard={draft.discard} storageFailed={draft.storageFailed} />

      <fieldset disabled={locked} className="rounded-2xl border border-line bg-card p-4 soft-card disabled:opacity-60">
        <legend className="sr-only">최종 스코어</legend>
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-x-2">
          <ScoreSide label={selfMatch ? "A팀" : "SDN"} value={scoreFor} min={recorded("A")} onChange={(v) => setScore("A", v)} tone={selfMatch ? "text-team-a" : "text-fg"} />
          <span className="col-start-2 row-start-2 self-center text-title-1 font-extrabold text-faint" aria-hidden>:</span>
          <ScoreSide label={selfMatch ? "B팀" : opponent} value={scoreAgainst} min={selfMatch ? recorded("B") : 0} onChange={(v) => setScore("B", v)} tone={selfMatch ? "text-team-b" : "text-fg"} />
        </div>
      </fieldset>

      <fieldset disabled={locked} className="space-y-3 disabled:opacity-60">
        <legend className="sr-only">득점 기록</legend>
        <div className="flex items-center justify-between gap-2">
          {selfMatch ? (
            <div className="flex rounded-xl bg-sunken p-0.5" role="group" aria-label="기록할 팀">
              {(["A", "B"] as const).map((t) => (
                <button key={t} type="button" aria-pressed={team === t} onClick={() => { setTeam(t); done(); }}
                  className="min-h-11 rounded-[10px] px-4 text-body-sm font-medium text-muted aria-pressed:bg-card aria-pressed:font-bold aria-pressed:text-fg aria-pressed:shadow-sm">
                  {t}팀 득점 <span className="tabular-nums">{recorded(t)}</span>
                </button>
              ))}
            </div>
          ) : <h2 className="text-title-3 font-bold text-fg">우리 팀 득점</h2>}
          <span className="text-caption text-muted" aria-live="polite">{recorded(team)} / {scoreOf(team)}골 입력</span>
        </div>

        {(rows.length > 0 || missing > 0) && teamRows(team).length + Math.max(0, missing) > 0 && (
          <ol className="overflow-hidden rounded-2xl border border-line bg-card">
            {teamRows(team).map(({ row, index }, n) => {
              const who = row.scorer === "own" ? ownLabel(team) : row.scorer === "unknown" ? "득점자 모름" : nameOf(row.scorer);
              const assist = ["own", "unknown"].includes(row.scorer) ? null
                : sel === index && mode === "assist" ? <span className="text-warn">도움 고르는 중</span>
                : row.assist === "" ? <span className="text-warn">도움 확인 필요</span>
                : row.assist === "none" ? "도움 없음" : `도움 ${nameOf(row.assist)}`;
              return (
                <li key={row.id ?? `new-${index}`} className={`flex min-h-14 items-center gap-1 border-b border-divider last:border-0 ${sel === index ? "bg-tint" : ""}`}>
                  <button type="button" onClick={() => select(index)} aria-pressed={sel === index} aria-label={`${n + 1}번째 골 ${who} 고치기`} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 pl-4 text-left">
                    <span className="w-5 shrink-0 text-body-sm tabular-nums text-muted">{n + 1}</span>
                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                      <span className="text-body font-bold text-fg">{who}</span>
                      {assist && <span className="ml-2 text-caption text-muted">{assist}</span>}
                    </span>
                  </button>
                  <button type="button" onClick={() => removeRow(index)} aria-label={`${n + 1}번째 득점 기록 삭제`} className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted"><X size={18} aria-hidden /></button>
                </li>
              );
            })}
            {missing > 0 && <li className="flex min-h-12 items-center gap-3 px-4 text-body-sm text-muted">
              <span className="w-5 shrink-0" aria-hidden>·</span>득점자 미입력 {missing}골 · 비워둬도 저장돼요
            </li>}
          </ol>
        )}

        {pool.length === 0 ? (
          <Link href={`/admin/matches/${matchId}/attendance`} className="block rounded-2xl bg-tint p-4 text-body-sm font-bold text-accent-strong">참석자를 등록하면 득점자를 고를 수 있어요 · 참석 관리</Link>
        ) : (
          <section className="rounded-2xl border border-line bg-card p-4 soft-card" aria-live="polite">
            {mode === "assist" && current ? <>
              <div className="flex items-center justify-between gap-2">
                <h3 className="min-w-0 break-keep text-title-3 font-bold text-fg [overflow-wrap:anywhere]">{nameOf(current.scorer)} 골 · 도움은?</h3>
                <button type="button" onClick={() => setMode("edit-scorer")} className="min-h-11 min-w-11 shrink-0 text-body-sm font-bold text-accent-strong">득점자 바꾸기</button>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <button type="button" onClick={() => pickAssist("none")} className={`${chip} border border-dashed border-line text-copy`}>도움 없음</button>
                <button type="button" onClick={() => pickAssist("")} className={`${chip} border border-dashed border-line text-copy`}>나중에</button>
                {candidates(team).filter((p) => p.id !== current.scorer).map((p) => nameChip(p, pickAssist, current.assist === p.id ? "bg-action text-white" : "bg-sunken text-fg"))}
              </div>
            </> : <>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-title-3 font-bold text-fg">{mode === "edit-scorer" && sel !== null ? "득점자 바꾸기" : "누가 넣었나요?"}</h3>
                {mode === "edit-scorer" && sel !== null
                  ? <button type="button" onClick={done} className="min-h-11 min-w-11 shrink-0 text-body-sm font-bold text-accent-strong">취소</button>
                  : <span className="text-caption text-muted">탭하면 1골 추가</span>}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {candidates(team).map((p) => nameChip(p, pickScorer, "bg-tint text-accent-strong"))}
                <button type="button" onClick={() => pickScorer("own")} className={`${chip} break-keep border border-dashed border-line text-copy`}>{ownLabel(team)}</button>
              </div>
            </>}
          </section>
        )}
      </fieldset>

      <FixedFormActions>
        {error && <div role="alert" className="text-body-sm text-danger">{error}<button type="button" onClick={() => window.location.assign(`/matches/${matchId}`)} className="block min-h-11 font-bold text-accent">입력 보관하고 최신 기록 보기</button></div>}
        <button type="button" disabled={locked} onClick={() => save(false)} className="primary-button w-full disabled:opacity-50">{pending ? "저장 중…" : "경기 기록 저장"}</button>
        <button type="button" disabled={locked} onClick={() => save(true)} className="min-h-11 w-full text-body-sm font-bold text-accent-strong disabled:opacity-50">점수만 저장 · 득점자는 나중에</button>
      </FixedFormActions>
    </div>
  );
}

function ScoreSide({ label, value, min, onChange, tone }: { label: string; value: number; min: number; onChange: (value: number) => void; tone: string }) {
  const btn = "icon-button bg-sunken text-fg disabled:opacity-40";
  return (
    <div className="row-span-3 row-start-1 grid min-w-0 grid-rows-subgrid text-center">
      <div className={`self-end break-keep text-body-sm font-bold [overflow-wrap:anywhere] ${tone}`}>{label}</div>
      <output className="block text-display font-extrabold tabular-nums text-fg" aria-label={`${label} 점수`}>{value}</output>
      <div className="mt-1 flex justify-center gap-2">
        <button type="button" disabled={value <= min} aria-label={`${label} 점수 줄이기`} onClick={() => onChange(Math.max(min, value - 1))} className={btn}><Minus size={16} aria-hidden /></button>
        <button type="button" aria-label={`${label} 점수 늘리기`} onClick={() => onChange(value + 1)} className={btn}><Plus size={16} aria-hidden /></button>
      </div>
    </div>
  );
}
