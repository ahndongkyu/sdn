"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, Share2, SlidersHorizontal } from "lucide-react";
import { publishFormation, saveFormation } from "@/lib/actions/formations";
import type { FormationLayout } from "@/lib/data/formations";
import { autoSplit, effectiveLineup, initialEditQuarter, PRESETS, QUARTERS, quarterCounts, quarterTarget, readFormation, serializeFormation, teamPool, TEAMS, updateLineup, withTeams, type Formation, type LineupDraft, type PlayerPosition, type PoolPlayer, type QuarterLineup, type QuarterTarget, type TeamKey } from "@/lib/formation-layout";
import { LINEUP_POSITION_COLORS, quarterCountColor, slotArea } from "@/lib/lineup-colors";
import { createLineupImage } from "@/lib/lineup-image";
import { toast } from "@/lib/toast";
import { MatchWorkflow } from "@/components/match/match-workflow";
import { DraftNotice } from "@/components/match/draft-notice";
import { LineupPitch } from "./lineup-pitch";

export type { PoolPlayer } from "@/lib/formation-layout";
const secondary = "min-h-11 rounded-xl border border-line bg-card px-3 py-2 text-body-sm disabled:opacity-50";
const primary = "primary-button w-full disabled:opacity-50";

export function MatchFormation({ matchId, userId, revision: serverRevision, opponent, details, pool: allPool, isManager, initial, selfMatch = false }: {
  matchId: string; userId: string; revision: number; opponent: string; details: string; pool: PoolPlayer[];
  isManager: boolean; initial: FormationLayout | null;
  /** 자체전: A팀/B팀으로 나눠 각각 라인업을 짠다 */
  selfMatch?: boolean;
}) {
  const router = useRouter();
  const storageKey = `formation:${userId}:${matchId}:v2`;
  const [recovery, setRecovery] = useState<{ formation: Formation; revision: number } | null>(null);
  const [storageFailed, setStorageFailed] = useState(false);
  const [saveError, setSaveError] = useState("");
  const serverRevisionRef = useRef(serverRevision);
  const storeDraft = useCallback((formation: Formation) => {
    try { sessionStorage.setItem(storageKey, JSON.stringify({ formation, revision: serverRevisionRef.current })); }
    catch { setStorageFailed(true); }
  }, [storageKey]);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active || !isManager) return;
      try {
        const raw = sessionStorage.getItem(storageKey);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved.formation?.A?.base && saved.formation?.B?.base && saved.formation?.teams && Number.isInteger(saved.revision)) setRecovery(saved);
        }
      } catch { setStorageFailed(true); }
    });
    return () => { active = false; };
  }, [storageKey, isManager]);
  const [formation, setFormation] = useState(() => readFormation(initial, allPool, selfMatch));
  // 자체전: "split" = 팀 나누기 화면. 팀이 아직 없으면 운영진은 팀 나누기부터 시작한다.
  const [team, setTeam] = useState<TeamKey | "split">(() => selfMatch && isManager && Object.keys(formation.teams).length === 0 ? "split" : "A");
  const teamKey: TeamKey = team === "split" ? "A" : team;
  const pool = teamPool(formation, allPool, teamKey, selfMatch);
  const draft = formation[teamKey];
  // 기본을 비우고 쿼터별로만 짰다면 운영진도 그 쿼터부터 보여준다
  const [quarter, setQuarter] = useState<number | "base">(() => isManager ? initialEditQuarter(draft) : 1);
  const [expanded, setExpanded] = useState(() => isManager && initialEditQuarter(draft) !== "base");
  // 탭 배치: 대기 선수 또는 구장 자리를 먼저 고르고, 다음 탭으로 넣기·교체·자리 바꾸기
  const [picked, setPicked] = useState<{ type: "bench"; id: string } | { type: "slot"; slot: number } | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareQuarter, setShareQuarter] = useState(1);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "dirty" | "saving" | "error">(initial ? "saved" : "idle");
  const [busy, setBusy] = useState(false);
  const [generated, setGenerated] = useState<{ url: string; file: File } | null>(null);
  const [canShare, setCanShare] = useState(false);
  const [fewestFirst, setFewestFirst] = useState(true);
  const formationRef = useRef(formation);
  const dirtyRef = useRef(false);
  const revisionRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queueRef = useRef<Promise<boolean>>(Promise.resolve(true));
  const urlRef = useRef<string | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const benchRef = useRef<HTMLElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const lineup = effectiveLineup(draft, quarter);
  const assignedIds = new Set(lineup.assignments.map(a => a.memberId));
  const bench = pool.filter(p => !assignedIds.has(p.id));
  const customCount = Object.keys(draft.overrides).length;
  // 선수별 출전 쿼터 수 (1~4쿼터 합산)와 권장 범위
  const counts = quarterCounts(draft, pool);
  const target = quarterTarget(pool.length);
  const countOf = (id: string) => counts.get(id) ?? 0;
  const byFewest = (a: PoolPlayer, b: PoolPlayer) => countOf(a.id) - countOf(b.id) || a.name.localeCompare(b.name, "ko");
  const byName = (a: PoolPlayer, b: PoolPlayer) => a.name.localeCompare(b.name, "ko");
  const average = pool.length ? [...counts.values()].reduce((sum, c) => sum + c, 0) / pool.length : 0;
  const shortCount = pool.filter(p => countOf(p.id) < target.low).length;
  const pickedLabel = picked?.type === "slot" ? PRESETS[lineup.preset][picked.slot]?.label : undefined;
  const pickedArea = pickedLabel ? slotArea(pickedLabel) : undefined;
  const positionOf = (id: string) => pool.find(p => p.id === id)?.position ?? null;
  // 대기 선수: 자리를 먼저 고르면 그 자리에 맞는 주 포지션 선수를 위로 모은다.
  const benchSorted = [...bench].sort(fewestFirst ? byFewest : byName);
  const benchGroups = pickedArea
    ? [
      { key: "fit", title: `${pickedLabel} 추천 · ${AREA_LABEL[pickedArea]}`, items: benchSorted.filter(p => p.position === pickedArea) },
      { key: "other", title: "다른 포지션", items: benchSorted.filter(p => p.position !== pickedArea) },
    ].filter(group => group.key === "fit" || group.items.length)
    : [{ key: "all", title: "", items: benchSorted }];

  const persist = useCallback((snapshot: Formation, revision: number) => {
    setSaveStatus("saving");
    const job = queueRef.current.catch(() => false).then(async () => {
      let ok = false;
      try {
        const result = await saveFormation(matchId, serializeFormation(snapshot, selfMatch), serverRevisionRef.current);
        ok = result.ok;
        if (result.ok) {
          serverRevisionRef.current = result.revision;
          if (revision === revisionRef.current) {
            try { sessionStorage.removeItem(storageKey); } catch { setStorageFailed(true); }
          } else storeDraft(formationRef.current);
          setSaveError("");
        } else setSaveError(result.message);
      } catch { setSaveError("연결을 확인하고 다시 저장해 주세요. 입력은 임시 보관되어 있어요."); }
      if (revision === revisionRef.current) {
        dirtyRef.current = !ok;
        setSaveStatus(ok ? "saved" : "error");
      }
      return ok;
    });
    queueRef.current = job;
    return job;
  }, [matchId, storageKey, storeDraft, selfMatch]);

  const flush = useCallback(async () => {
    if (!isManager) return true;
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    if (!dirtyRef.current) return queueRef.current;
    return persist(formationRef.current, revisionRef.current);
  }, [isManager, persist]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirtyRef.current) { event.preventDefault(); event.returnValue = ""; }
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      if (timerRef.current) clearTimeout(timerRef.current);
      // 다른 앱 내 메뉴로 이동해도 마지막 편집값을 저장한다.
      if (dirtyRef.current) void flush();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, [flush]);

  function change(nextDraft: LineupDraft) { commit({ ...formationRef.current, [teamKey]: nextDraft }); }
  function commit(next: Formation, restoring = false) {
    if (!isManager || busy || (recovery && !restoring)) return;
    setFormation(next); formationRef.current = next;
    storeDraft(next);
    dirtyRef.current = true;
    const revision = ++revisionRef.current;
    setSaveStatus("dirty");
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null; setGenerated(null);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void persist(next, revision);
    }, 600);
  }

  function edit(next: QuarterLineup) { change(updateLineup(formationRef.current[teamKey], quarter, next)); }
  function memberAt(slot: number) { return lineup.assignments.find(a => a.slot === slot)?.memberId; }
  function arrange(next: { slot: number; memberId: string }[]) {
    edit({ ...lineup, assignments: next.sort((a, b) => a.slot - b.slot) });
    setPicked(null);
  }
  // 자리에 선수 넣기. 원래 있던 선수는 대기로, 넣는 선수가 다른 자리에 있었다면 그 자리는 빈다.
  function put(slot: number, memberId: string) {
    arrange([...lineup.assignments.filter(a => a.slot !== slot && a.memberId !== memberId), { slot, memberId }]);
  }
  function swap(from: number, to: number) {
    const a = memberAt(from), b = memberAt(to);
    arrange([
      ...lineup.assignments.filter(x => x.slot !== from && x.slot !== to),
      ...(a ? [{ slot: to, memberId: a }] : []),
      ...(b ? [{ slot: from, memberId: b }] : []),
    ]);
  }
  function tapSlot(slot: number) {
    if (picked?.type === "bench") return put(slot, picked.id);
    if (picked?.type === "slot") return picked.slot === slot ? setPicked(null) : swap(picked.slot, slot);
    setPicked({ type: "slot", slot });
    // 고른 다음엔 대기 선수 목록이 보이게
    requestAnimationFrame(() => benchRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }
  function tapBench(memberId: string) {
    if (picked?.type === "slot") return put(picked.slot, memberId);
    const next = picked?.type === "bench" && picked.id === memberId ? null : { type: "bench" as const, id: memberId };
    setPicked(next);
    if (next) requestAnimationFrame(() => boardRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }
  function onBenchClick(event: React.MouseEvent<HTMLButtonElement>) {
    const id = event.currentTarget.dataset.memberId;
    if (id) tapBench(id);
  }
  function benchOut(slot: number) { arrange(lineup.assignments.filter(a => a.slot !== slot)); }
  async function navigate(path: string) {
    setBusy(true);
    if (await flush()) router.push(path);
    else toast("저장하지 못했어요. 다시 시도해 주세요.");
    setBusy(false);
  }
  function switchQuarter(q: number | "base") {
    setQuarter(q); setPicked(null);
    requestAnimationFrame(() => editorRef.current?.scrollIntoView({ block: "start" }));
  }
  function setSharing(open: boolean) {
    setShareOpen(open);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: "start" }));
  }
  async function generate() {
    setBusy(true);
    try {
      if (!(await flush())) { toast("라인업 저장 후 다시 시도해 주세요."); return; }
      const blob = await createLineupImage(formationRef.current[teamKey], pool, title, details);
      const file = new File([blob], `SDN_라인업_${(selfMatch ? `자체전_${teamKey}팀` : opponent).replace(/[\\/:*?"<>|]/g, "_")}_전체.png`, { type: "image/png" });
      const url = URL.createObjectURL(blob);
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = url;
      setGenerated({ url, file });
      setCanShare(Boolean(navigator.canShare?.({ files: [file] })));
    } catch { toast("공유 이미지를 만들지 못했어요. 다시 시도해 주세요."); }
    finally { setBusy(false); }
  }
  async function shareFile() {
    if (!generated) return;
    setBusy(true);
    try { await navigator.share({ files: [generated.file], title: "SDN 라인업" }); }
    catch (error) { if ((error as Error).name !== "AbortError") toast("공유하지 못했어요. 이미지 저장을 이용해 주세요."); }
    finally { setBusy(false); }
  }
  async function notify() {
    setBusy(true);
    try {
      if (!(await flush())) { toast("라인업 저장 후 알림을 보낼 수 있어요."); return; }
      toast(await publishFormation(matchId) ? "참석자에게 라인업 알림을 보냈어요" : "알림을 보내지 못했어요");
    } catch { toast("알림을 보내지 못했어요. 다시 시도해 주세요."); }
    finally { setBusy(false); }
  }
  const shown = effectiveLineup(draft, shareQuarter);
  const title = selfMatch ? `SDN 자체전 · ${teamKey}팀` : `SDN FC vs ${opponent}`;
  const sub = selfMatch ? `자체전 · 참석 ${allPool.length}명` : `vs ${opponent} · 참석 ${pool.length}명`;

  return <div ref={topRef} className="lineup-surface space-y-4">
    {isManager && !shareOpen ? <MatchWorkflow matchId={matchId} current={2} title="포메이션" sub={sub} onNavigate={path => void navigate(path)} disabled={busy} />
    : <div className="space-y-1">
      <div className="flex items-center gap-1">
        <button type="button" disabled={busy} aria-label={shareOpen ? "공유 미리보기 닫기" : "경기 상세로"} onClick={() => shareOpen ? setSharing(false) : void navigate(`/matches/${matchId}`)} className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-xl text-fg"><ArrowLeft size={20} aria-hidden /></button>
        <h1 className="min-w-0 flex-1 truncate text-title-2 font-bold text-fg">{shareOpen ? "라인업 공유" : "라인업"}</h1>
      </div>
      {!shareOpen && <p className="text-body-sm text-muted">{sub}</p>}
    </div>}
    {isManager && <DraftNotice available={Boolean(recovery)} storageFailed={storageFailed} restore={() => {
      if (!recovery) return;
      serverRevisionRef.current = recovery.revision;
      const restored = readFormation(serializeFormation(recovery.formation, selfMatch), allPool, selfMatch);
      setRecovery(null); commit(restored, true);
    }} discard={() => {
      try { sessionStorage.removeItem(storageKey); } catch { setStorageFailed(true); }
      setRecovery(null);
    }} />}
    {saveError && <div role="alert" className="rounded-xl border border-danger/30 p-3 text-body-sm text-danger">{saveError}<button type="button" onClick={() => window.location.assign(`/matches/${matchId}`)} className="mt-2 block min-h-11 underline">입력 보관하고 최신 기록 보기</button></div>}
    {shareOpen ? <>
      <QuarterTabs value={shareQuarter} onChange={setShareQuarter} />
      <section className="space-y-3 rounded-2xl border border-line bg-card p-3" aria-label={`${shareQuarter}쿼터 공유 미리보기`}>
        <div><h2 className="break-words font-bold">{selfMatch ? <>SDN 자체전 <span className="text-body-sm font-normal text-muted">{teamKey}팀</span></> : <>SDN FC <span className="text-body-sm font-normal text-muted">vs {opponent}</span></>}</h2><p className="mt-1 text-caption text-muted">{details}</p></div>
        <div className="flex justify-between text-caption"><span>{shareQuarter}쿼터</span><span className="text-muted">{shown.preset}</span></div>
        <LineupPitch lineup={shown} pool={pool} />
        <p className="border-t border-line pt-3 text-caption text-muted">{shareQuarter}쿼터 · {shown.assignments.length}/11명 배치 · 참석 {pool.length}명</p>
      </section>
      <p className="text-caption text-muted">쿼터를 눌러 선수 배치를 하나씩 확인하세요.</p>
      <div className="rounded-xl bg-tint p-4"><p className="text-body-sm font-bold">공유할 때는 전체를 한 장으로</p><p className="mt-1 text-caption text-muted">1~4쿼터를 고해상도 2×2 이미지로 만들어요.</p></div>
      <button type="button" onClick={() => void generate()} disabled={busy} className={primary}>{busy ? "처리 중…" : "전체 4쿼터 이미지 만들기"}</button>
      {generated && <section className="space-y-3 rounded-xl border border-line bg-card p-3">
        <div role="status"><h2 className="text-body-sm font-bold">공유 이미지 준비 완료</h2><p className="mt-1 text-caption text-muted">2400 × 3200px · PNG · 1~4쿼터 2×2</p></div>
        <Image unoptimized src={generated.url} alt="1~4쿼터 라인업을 2×2로 묶은 공유 이미지" width={2400} height={3200} className="h-auto w-full rounded-lg" />
        {canShare && <button type="button" onClick={() => void shareFile()} disabled={busy} className={primary}>이미지 공유하기</button>}
        <a href={generated.url} download={generated.file.name} className={`${secondary} flex w-full items-center justify-center`}>이미지 저장</a>
      </section>}
      {isManager && <button type="button" onClick={() => void notify()} disabled={busy} className={`${secondary} w-full`}>참석자에게 라인업 알림 보내기</button>}
      <button type="button" disabled={busy} onClick={() => setSharing(false)} className={`${secondary} w-full`}>{isManager ? "라인업 편집으로 돌아가기" : "라인업으로 돌아가기"}</button>
    </> : <>
      {selfMatch && <TeamTabs value={team} onChange={next => { setTeam(next); setPicked(null); }} counts={{ A: teamPool(formation, allPool, "A", true).length, B: teamPool(formation, allPool, "B", true).length }} canSplit={isManager} />}
      {team === "split" ? <TeamSplitEditor pool={allPool} teams={formation.teams} disabled={busy || Boolean(recovery)} saveStatus={saveStatus}
        onChange={teams => commit(withTeams(formationRef.current, teams, allPool))} onDone={() => { setTeam("A"); requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: "start" })); }} />
      : <>
      {isManager && pool.length > 0 && <div className="flex min-h-11 items-center gap-3 rounded-xl bg-tint px-3">
        <p className="min-w-0 flex-1 text-body-sm text-copy">1인 평균 <b className="font-bold text-accent-strong">{average.toFixed(1)}</b>쿼터 · 권장 <b className="font-bold text-accent-strong">{target.low === target.high ? target.low : `${target.low}~${target.high}`}</b></p>
        <span className={`shrink-0 text-body-sm font-bold ${![...counts.values()].some(Boolean) ? "text-muted" : shortCount ? "text-danger" : "text-accent-strong"}`}>{counts.size && ![...counts.values()].some(Boolean) ? "배치 전" : shortCount ? `${shortCount}명 부족` : "고르게 배치됨"}</span>
      </div>}
      {!isManager && <QuarterTabs value={quarter as number} onChange={switchQuarter} />}
      <div ref={editorRef} className="scroll-mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1 basis-36 max-[372px]:basis-full">
          <h2 className="break-keep text-title-3 font-bold text-fg">{quarter === "base" ? (customCount ? "기본 라인업" : "라인업 · 1~4쿼터 공통") : `${quarter}쿼터 라인업`}</h2>
          <p className="break-keep text-caption text-muted">{lineup.assignments.length}/11명{quarter !== "base" && !draft.overrides[quarter] ? " · 기본 라인업 사용 중" : ""}{isManager && <span role="status"> · {saveStatus === "error" ? <button type="button" onClick={() => void flush()} className="min-h-11 font-bold text-lose-tx">저장 실패 · 다시 시도</button> : saveStatus === "saving" || saveStatus === "dirty" ? "저장 중…" : "자동 저장"}</span>}</p>
        </div>
        {isManager ? <div className="flex shrink-0 items-center gap-2 max-[372px]:w-full">
          <button type="button" aria-expanded={expanded} aria-controls="quarter-options" onClick={() => { setExpanded(!expanded); if (expanded) switchQuarter("base"); }} className="flex min-h-11 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-line bg-card px-2 text-body-sm font-bold text-copy aria-expanded:border-accent aria-expanded:bg-tint aria-expanded:text-accent-strong"><SlidersHorizontal size={16} aria-hidden />쿼터별{customCount ? ` ${customCount}` : ""}</button>
          <label className="flex-1"><span className="sr-only">포메이션 선택</span><select value={lineup.preset} disabled={busy || Boolean(recovery)} onChange={e => edit({ ...lineup, preset: e.target.value })} className="min-h-11 w-full min-w-24 rounded-xl border border-line bg-card px-2 text-title-3 font-bold text-fg">{Object.keys(PRESETS).map(p => <option key={p}>{p}</option>)}</select></label>
        </div> : <span className="text-body-sm text-muted">{lineup.preset}</span>}
      </div>
      {isManager && expanded && <div id="quarter-options" className="space-y-2">
        <div className="flex gap-2" role="group" aria-label="편집할 라인업">{(["base", ...QUARTERS] as const).map(q => <button type="button" key={q} onClick={() => switchQuarter(q)} aria-pressed={quarter === q} className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-card px-1 text-body-sm font-medium text-muted aria-pressed:border-accent aria-pressed:bg-tint aria-pressed:font-bold aria-pressed:text-accent-strong">{q === "base" ? "기본" : `${q}Q`}{q !== "base" && draft.overrides[q] && <span className="ml-0.5 text-accent" aria-label="별도 배치">•</span>}</button>)}</div>
        <p className="text-caption text-muted">따로 바꾸지 않은 쿼터는 기본 라인업을 따라가요.{quarter !== "base" && draft.overrides[quarter] && <> <button type="button" onClick={() => { const overrides = { ...draft.overrides }; delete overrides[quarter]; change({ ...draft, overrides }); setPicked(null); }} className="min-h-11 font-bold text-accent-strong">기본으로 되돌리기</button></>}</p>
      </div>}
      <div ref={boardRef}>
        {isManager && <PickGuide picked={picked} lineup={lineup} pool={pool} onBenchOut={benchOut} onCancel={() => setPicked(null)} />}
        <LineupPitch lineup={lineup} pool={pool} onSelect={isManager && !recovery ? tapSlot : undefined} selectedSlot={picked?.type === "slot" ? picked.slot : null} targeting={picked !== null} fitArea={picked?.type === "bench" ? positionOf(picked.id) : null} preferredOf={isManager ? positionOf : undefined} badge={isManager ? id => <QuarterBadge count={countOf(id)} target={target} onPitch /> : undefined} />
        
      </div>
      <section ref={benchRef} className="scroll-mb-24 rounded-2xl border border-line bg-card p-4">
        <div className="flex items-center justify-between gap-2"><h2 className="text-title-3 font-bold text-fg">대기 선수 <span className="tabular-nums text-muted">{bench.length}</span></h2>{isManager && bench.length > 1 && <div className="flex shrink-0 gap-2 rounded-xl bg-sunken p-0.5" role="group" aria-label="대기 선수 정렬">{([[true, "덜 뛴 순"], [false, "이름순"]] as const).map(([value, label]) => <button type="button" key={label} aria-pressed={fewestFirst === value} onClick={() => setFewestFirst(value)} className="min-h-11 rounded-[10px] px-3 text-body-sm font-medium text-muted aria-pressed:bg-card aria-pressed:font-bold aria-pressed:text-fg aria-pressed:shadow-sm">{label}</button>)}</div>}</div>
        {isManager && picked?.type === "slot" && <p className="mt-1 text-body-sm text-muted"><b className="font-bold text-accent">{PRESETS[lineup.preset][picked.slot]?.label}</b> 자리에 넣을 선수를 탭하세요.</p>}
        {isManager ? benchGroups.map(group => <div key={group.key}>
          {group.title && <p className="mt-3 text-caption font-bold text-muted">{group.title}</p>}
          {group.items.length ? <div className="mt-2 flex flex-wrap gap-2">{group.items.map(p => <button type="button" key={p.id} disabled={Boolean(recovery) || busy} data-member-id={p.id} onClick={onBenchClick} aria-pressed={picked?.type === "bench" && picked.id === p.id} className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border bg-sunken px-3 text-body-sm font-medium text-fg aria-pressed:border-accent aria-pressed:bg-tint aria-pressed:font-bold aria-pressed:text-accent-strong disabled:opacity-50 ${group.key === "fit" ? "border-accent/60" : "border-transparent"}`}>{p.position && <PositionBadge position={p.position} />}{p.name}<QuarterBadge count={countOf(p.id)} target={target} /></button>)}</div>
            : group.key === "fit" && <p className="mt-1 text-body-sm text-muted">맞는 포지션의 대기 선수가 없어요.</p>}
        </div>)
        : <div className="mt-2 flex flex-wrap gap-2">{bench.map(p => <span key={p.id} className="rounded-lg bg-sunken px-2 py-1 text-body-sm text-copy">{p.name}</span>)}</div>}
        {pool.length === 0 && <p className="mt-2 text-body-sm text-muted">참석자를 등록하면 라인업을 배치할 수 있어요.{isManager && <> <button type="button" disabled={busy} onClick={() => void navigate(`/admin/matches/${matchId}/attendance`)} className="min-h-11 font-bold text-accent-strong">참석 관리</button></>}</p>}
        {pool.length > 0 && !bench.length && <p className="mt-2 text-body-sm text-muted">참석자 전원이 배치됐어요.</p>}
      </section>
      <button type="button" disabled={Boolean(recovery)} onClick={() => { setShareQuarter(quarter === "base" ? 1 : quarter); setSharing(true); }} className={`${primary}`}><Share2 size={17} />라인업 공유하기</button>
      </>}
      {isManager && !shareOpen && <button type="button" disabled={busy} onClick={() => void navigate(`/admin/matches/${matchId}/result`)} className="min-h-11 w-full text-body-sm font-bold text-accent">다음: 경기 기록</button>}
    </>}
  </div>;
}

function QuarterTabs({ value, onChange }: { value: number; onChange: (q: number) => void }) {
  return <div className="flex gap-1 rounded-xl border border-line bg-card p-1" role="group" aria-label="미리 볼 쿼터">
    {QUARTERS.map(q => <button type="button" key={q} aria-pressed={value === q} onClick={() => onChange(q)} className={`min-h-11 flex-1 rounded-lg text-body-sm font-medium ${value === q ? "bg-tint text-accent" : "text-muted"}`}>{q}Q</button>)}
  </div>;
}

function QuarterBadge({ count, target, onPitch = false }: { count: number; target: QuarterTarget; onPitch?: boolean }) {
  return <span style={{ background: quarterCountColor(count, target) }} className={onPitch
    ? "absolute -right-3 -top-2 flex h-4 min-w-5 items-center justify-center rounded-full border border-white/90 px-1 text-[9px] font-extrabold leading-none text-white"
    : "flex h-[18px] min-w-6 shrink-0 items-center justify-center rounded-full px-2 text-badge font-extrabold leading-none text-white"}>
    <span aria-hidden>{count}Q</span><span className="sr-only">{count}쿼터 출전</span>
  </span>;
}

function PickGuide({ picked, lineup, pool, onBenchOut, onCancel }: {
  picked: { type: "bench"; id: string } | { type: "slot"; slot: number } | null;
  lineup: QuarterLineup; pool: PoolPlayer[]; onBenchOut: (slot: number) => void; onCancel: () => void;
}) {
  const nameOf = (id?: string) => pool.find(p => p.id === id)?.name;
  const slotMember = picked?.type === "slot" ? lineup.assignments.find(a => a.slot === picked.slot)?.memberId : undefined;
  const label = picked?.type === "slot" ? PRESETS[lineup.preset][picked.slot]?.label : "";
  if (!picked && lineup.assignments.length >= 11) return null;
  const message = !picked ? "빈 자리를 탭하고 대기 선수를 탭하면 들어가요."
    : picked.type === "bench" ? <><b className="text-accent">{nameOf(picked.id)}</b> 선택됨 · 넣을 자리를 탭하세요</>
    : slotMember ? <><b className="text-accent">{label} {nameOf(slotMember)}</b> 선택됨 · 대기 선수를 탭하면 교체, 다른 자리를 탭하면 자리 바꾸기</>
    : <><b className="text-accent">{label}</b> 자리 선택됨 · 넣을 대기 선수를 탭하세요</>;
  return <div className="mb-2 flex min-h-11 items-center gap-2 text-body-sm text-muted" role="status">
    <p className="min-w-0 flex-1">{message}</p>
    {picked?.type === "slot" && slotMember && <button type="button" onClick={() => onBenchOut(picked.slot)} className="min-h-11 min-w-11 shrink-0 rounded-xl border border-line bg-card px-3 text-body-sm font-bold text-copy">대기로 빼기</button>}
    {picked && <button type="button" onClick={onCancel} className="min-h-11 min-w-11 shrink-0 rounded-xl px-2 text-body-sm font-bold text-accent">취소</button>}
  </div>;
}

const AREA_LABEL: Record<PlayerPosition, string> = { GK: "골키퍼", DF: "수비수", MF: "미드필더", FW: "공격수" };

function PositionBadge({ position }: { position: PlayerPosition }) {
  const color = LINEUP_POSITION_COLORS[position];
  return <span style={{ backgroundColor: color.background, color: color.foreground, borderColor: color.border }} className="flex h-[18px] min-w-[26px] shrink-0 items-center justify-center rounded-lg border px-1 text-badge font-extrabold leading-none">
    <span aria-hidden>{position}</span><span className="sr-only">{AREA_LABEL[position]}</span>
  </span>;
}

function TeamTabs({ value, onChange, counts, canSplit }: { value: TeamKey | "split"; onChange: (team: TeamKey | "split") => void; counts: Record<TeamKey, number>; canSplit: boolean }) {
  const tabs: (TeamKey | "split")[] = canSplit ? ["split", ...TEAMS] : TEAMS;
  return <div className="flex gap-1 rounded-xl border border-line bg-card p-1" role="group" aria-label="자체전 팀">
    {tabs.map(t => <button type="button" key={t} aria-pressed={value === t} onClick={() => onChange(t)}
      className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg text-body-sm font-bold text-muted aria-pressed:bg-tint aria-pressed:text-accent">
      {t === "split" ? "팀 나누기" : <><TeamDot team={t} />{t}팀 <span className="text-caption font-medium">{counts[t]}명</span></>}
    </button>)}
  </div>;
}

export function TeamDot({ team }: { team: TeamKey }) {
  return <span aria-hidden className={`inline-block size-2.5 shrink-0 rounded-full ${team === "A" ? "bg-team-a" : "bg-team-b-fill"}`} />;
}

// 자체전 팀 나누기: 참석자마다 A/B를 고른다. 자동 나누기는 포지션별로 번갈아 배정.
function TeamSplitEditor({ pool, teams, disabled, saveStatus, onChange, onDone }: {
  pool: PoolPlayer[]; teams: Record<string, TeamKey>; disabled: boolean; saveStatus: string;
  onChange: (teams: Record<string, TeamKey>) => void; onDone: () => void;
}) {
  const count = (t: TeamKey) => pool.filter(p => teams[p.id] === t).length;
  const unassigned = pool.filter(p => !teams[p.id]).length;
  function set(id: string, team: TeamKey) {
    const next = { ...teams };
    if (next[id] === team) delete next[id]; else next[id] = team;
    onChange(next);
  }
  function auto() {
    if (Object.keys(teams).length && !window.confirm("지금 나눈 팀을 지우고 포지션별로 다시 나눌까요? 팀별 라인업 배치도 다시 해야 해요.")) return;
    onChange(autoSplit(pool));
  }
  return <section className="space-y-3 rounded-2xl border border-line bg-card p-4" aria-labelledby="team-split-title">
    <div className="flex items-center justify-between gap-2">
      <div><h2 id="team-split-title" className="text-body-sm font-bold">팀 나누기</h2><p className="mt-1 text-caption text-muted">A <b className="text-fg">{count("A")}</b> · B <b className="text-fg">{count("B")}</b>{unassigned ? ` · 미배정 ${unassigned}` : ""}<span className="ml-2" role="status">{saveStatus === "saving" || saveStatus === "dirty" ? "저장 중…" : saveStatus === "error" ? "저장 실패" : ""}</span></p></div>
      <button type="button" disabled={disabled || pool.length < 2} onClick={auto} className="min-h-11 shrink-0 rounded-xl border border-line bg-sunken px-3 text-body-sm font-bold disabled:opacity-50">자동 나누기</button>
    </div>
    {pool.length === 0 ? <p className="text-body-sm text-muted">참석자를 등록하면 팀을 나눌 수 있어요.</p> :
      <ul className="divide-y divide-line">{pool.map(p => <li key={p.id} className="flex items-center gap-2 py-2">
        {p.position && <PositionBadge position={p.position} />}
        <span className="min-w-0 flex-1 truncate text-body-sm">{p.name}</span>
        <div className="flex shrink-0 gap-1" role="group" aria-label={`${p.name} 팀`}>
          {TEAMS.map(t => <button type="button" key={t} disabled={disabled} aria-pressed={teams[p.id] === t} onClick={() => set(p.id, t)}
            className={`min-h-11 min-w-12 rounded-lg border text-body-sm font-bold disabled:opacity-50 ${teams[p.id] === t ? t === "A" ? "border-team-a bg-team-a text-white" : "border-ink bg-team-b-fill text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.6)]" : "border-line bg-sunken text-muted"}`}>{t}</button>)}
        </div>
      </li>)}</ul>}
    <button type="button" disabled={disabled || count("A") === 0} onClick={onDone} className={primary}>A팀 라인업 짜기 →</button>
  </section>;
}
