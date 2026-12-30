"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { saveAttendanceSelection } from "@/lib/actions/matches";
import { useFormDraft } from "@/lib/hooks/use-form-draft";
import { FixedFormActions } from "./fixed-form-actions";
import { DraftNotice } from "./draft-notice";
import { POSITION_BADGE, type Position } from "@/lib/mock";

type St = "going" | "notGoing" | "undecided";
type Member = { id: string; name: string; position1: Position };
// 투표 화면과 같은 순서: 참석 · 미정 · 불참
const OPTS: { v: St; label: string; on: string }[] = [
  { v: "going", label: "참석", on: "var(--vote-going)" },
  { v: "undecided", label: "미정", on: "var(--vote-draw)" },
  { v: "notGoing", label: "불참", on: "var(--vote-lose)" },
];
const FILTERS = [["all", "전체"], ["going", "참석"], ["undecided", "미정"], ["notGoing", "불참"], ["none", "미응답"]] as const;
type Filter = (typeof FILTERS)[number][0];

export function AttendanceManager({ matchId, members, initial, userId, guestCount }: {
  matchId: string;
  userId: string;
  guestCount: number;
  members: Member[];
  initial: Record<string, { status: St; source: "self" | "manager" }>;
}) {
  const router = useRouter();
  const draft = useFormDraft(`attendance:${userId}:${matchId}:v1`, { changes: {} as Record<string, St>, initial });
  const { changes, initial: base } = draft.value;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  // 아무도 안 고른 회원은 '미응답'(null) — 미정과 구분한다
  const statusOf = (id: string): St | null => changes[id] ?? base[id]?.status ?? null;
  const counts: Record<Exclude<Filter, "all">, number> = { going: 0, undecided: 0, notGoing: 0, none: 0 };
  members.forEach((m) => counts[statusOf(m.id) ?? "none"]++);
  const visible = members.filter((m) => m.name.includes(query.trim()) && (filter === "all" || (statusOf(m.id) ?? "none") === filter));

  // 같은 버튼을 다시 누르면 이번에 바꾼 것을 되돌린다
  function change(id: string, value: St) {
    const next = { ...changes };
    if (value === base[id]?.status || (next[id] === value)) delete next[id];
    else next[id] = value;
    draft.change({ ...draft.value, changes: next });
  }

  function save(formation: boolean) {
    setError("");
    start(async () => {
      try {
        const result = await saveAttendanceSelection(matchId, Object.entries(changes).map(([memberId, status]) => ({
          memberId, status, expectedStatus: base[memberId]?.status ?? null,
        })));
        if (!result.ok) { setError(result.message); return; }
        draft.clear();
        router.push(`${formation ? `/matches/${matchId}/formation` : `/matches/${matchId}`}?toast=${encodeURIComponent(result.message)}`);
      } catch {
        setError("명단을 저장하지 못했어요. 선택은 유지되니 다시 시도해주세요.");
      }
    });
  }

  return (
    <div className="space-y-3">
      <DraftNotice available={!!draft.recovery} restore={draft.restore} discard={draft.discard} storageFailed={draft.storageFailed} />
      <div className="sticky top-0 z-10 -mx-4 space-y-2 bg-bg px-4 py-1">
        <div className="flex items-center gap-2 rounded-xl border border-line bg-card px-3">
          <Search size={18} className="shrink-0 text-muted" aria-hidden />
          <input type="search" aria-label="회원 이름 검색" placeholder="회원 이름 검색" value={query} onChange={(e) => setQuery(e.target.value)} className="min-h-11 min-w-0 flex-1 bg-transparent text-body text-fg" />
        </div>
        <div className="grid grid-cols-5 gap-2" aria-label="참석 상태 필터">
          {FILTERS.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}
              className="flex min-h-12 flex-col items-center justify-center rounded-xl border border-line bg-card py-1 text-body-sm font-medium text-muted aria-pressed:border-accent aria-pressed:bg-tint aria-pressed:font-bold aria-pressed:text-accent-strong">
              {label} <span className="text-caption tabular-nums">{value === "all" ? members.length : counts[value]}</span>
            </button>
          ))}
        </div>
      </div>
      <fieldset disabled={pending || !!draft.recovery} className="overflow-hidden rounded-2xl border border-line bg-card disabled:opacity-60">
        <legend className="sr-only">회원별 참석 여부</legend>
        {visible.map((m) => {
          const status = statusOf(m.id);
          const badge = POSITION_BADGE[m.position1];
          const note = changes[m.id] ? "변경됨" : base[m.id]?.source === "self" ? "본인 투표" : base[m.id]?.source === "manager" ? "운영진 등록" : null;
          return (
            <div key={m.id} className="flex min-h-14 flex-wrap items-center gap-2 border-b border-divider px-4 py-2 last:border-0">
              <span className="inline-flex h-[22px] w-8 shrink-0 items-center justify-center rounded-lg text-badge font-bold" style={{ background: badge.bg, color: badge.fg }}>{m.position1}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-body font-bold text-fg [overflow-wrap:anywhere]">{m.name}</span>
                {note && <span className={`block text-caption ${changes[m.id] ? "font-bold text-accent" : "text-muted"}`}>{note}</span>}
              </span>
              <div className="grid shrink-0 grid-cols-3 gap-2 max-[340px]:w-full" role="group" aria-label={`${m.name} 참석 상태`}>
                {OPTS.map((o) => {
                  const on = status === o.v;
                  return (
                    <button key={o.v} type="button" aria-pressed={on} onClick={() => change(m.id, o.v)}
                      className="min-h-11 min-w-11 rounded-xl bg-sunken px-2 text-body-sm font-bold"
                      style={on ? { background: o.on, color: "#fff" } : { color: "var(--sdn-muted)" }}>
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        {visible.length === 0 && <p className="px-4 py-8 text-center text-body-sm text-muted">해당하는 회원이 없어요.</p>}
      </fieldset>
      <p className="text-caption text-muted">본인 투표도 같은 명단에 반영돼요. 같은 버튼을 다시 누르면 바꾼 것이 취소돼요.</p>
      <FixedFormActions>
        <div className="flex items-center justify-between"><strong className="text-body-sm font-bold text-fg" aria-live="polite">참석 {counts.going + guestCount}명{guestCount > 0 && <span className="font-medium text-muted"> (용병 {guestCount})</span>}</strong><span className="text-caption text-muted">{Object.keys(changes).length ? `${Object.keys(changes).length}명 변경 · 저장 전` : "변경 없음"}</span></div>
        {error && <div role="alert" className="text-body-sm text-danger">{error}<button type="button" onClick={() => window.location.assign(`/matches/${matchId}`)} className="block min-h-11 text-accent">입력 보관하고 최신 기록 보기</button></div>}
        <button type="button" disabled={pending || !!draft.recovery} onClick={() => save(true)} className="primary-button w-full disabled:opacity-50">{pending ? "저장 중…" : "저장하고 포메이션 만들기"}</button>
        <button type="button" disabled={pending || !!draft.recovery} onClick={() => save(false)} className="min-h-11 w-full text-body-sm font-bold text-accent-strong disabled:opacity-50">저장하고 나가기</button>
      </FixedFormActions>
    </div>
  );
}
