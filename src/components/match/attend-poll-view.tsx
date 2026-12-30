"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Clock, ChevronRight, ChevronDown, Send, X } from "lucide-react";
import { POSITION_COLOR, type Position } from "@/lib/mock";
import { setAttendance } from "@/lib/actions/matches";
import { addAttendComment, deleteAttendComment } from "@/lib/actions/attend";
import type { AttendComment } from "@/lib/data/attend";
import { toast } from "@/lib/toast";

type Status = "going" | "notGoing" | "undecided";
type Person = { name: string; position1: string };

const OPTS: { v: Status; label: string; color: string }[] = [
  // 순서는 홈·경기 상세와 같게: 참석 · 미정 · 불참
  { v: "going", label: "참석", color: "var(--sdn-win)" },
  { v: "undecided", label: "미정", color: "var(--sdn-draw)" },
  { v: "notGoing", label: "불참", color: "var(--sdn-danger)" },
];

export function AttendPollView({
  matchId,
  title,
  dateLine,
  place,
  groups,
  myStatus: initialMyStatus,
  comments,
  canInteract,
  myMemberId,
}: {
  matchId: string;
  title: string;
  dateLine: string;
  place: string;
  groups: { going: Person[]; notGoing: Person[]; undecided: Person[]; noResponse: Person[] };
  myStatus: Status | null;
  comments: AttendComment[];
  canInteract: boolean;
  myMemberId: string | null;
}) {
  const router = useRouter();
  const [myStatus, setMyStatus] = useOptimistic(initialMyStatus);
  const counts = { going: groups.going.length, notGoing: groups.notGoing.length, undecided: groups.undecided.length };
  if (myStatus !== initialMyStatus) {
    if (initialMyStatus) counts[initialMyStatus] -= 1;
    if (myStatus) counts[myStatus] += 1;
  }
  const [showModal, setShowModal] = useState(false);
  const [newC, setNewC] = useState("");
  const [pending, start] = useTransition();

  const total = counts.going + counts.notGoing + counts.undecided;

  function vote(v: Status) {
    if (!canInteract || pending || v === myStatus) return;
    start(async () => {
      setMyStatus(v);
      try {
        const result = await setAttendance(matchId, v);
        if (result.ok) router.refresh();
        else toast(result.message);
      } catch {
        toast("참석 여부를 저장하지 못했어요. 다시 시도해주세요.");
      }
    });
  }

  function submit() {
    if (!newC.trim()) return;
    start(async () => {
      const result = await addAttendComment(matchId, newC);
      if (!result.ok) { toast(result.message); return; }
      setNewC("");
      router.refresh();
    });
  }
  function remove(id: string) {
    if (!window.confirm("댓글을 삭제할까요?")) return;
    start(async () => {
      const result = await deleteAttendComment(matchId, id);
      if (!result.ok) toast(result.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {/* 투표 카드 */}
      <div className="rounded-2xl border border-line bg-card p-4 soft-card">
        <div className="mb-3 flex items-center gap-1.5 rounded-lg border border-warn/30 bg-warn/10 px-3 py-2 text-caption font-medium text-copy">
          <Clock size={14} aria-hidden /> 경기 시작 전까지 투표할 수 있어요
        </div>
        <div className="mb-4">
          <div className="break-keep text-body font-bold [overflow-wrap:anywhere]">{title}</div>
          <div className="mt-1 text-body-sm text-muted">{dateLine}</div>
          {place && <div className="break-keep text-body-sm text-muted [overflow-wrap:anywhere]">{place}</div>}
        </div>

        <div className="space-y-2">
          {OPTS.map((o) => {
            const c = counts[o.v];
            const mine = myStatus === o.v;
            const pct = total ? (c / total) * 100 : 0;
            return (
              <button
                key={o.v}
                onClick={() => vote(o.v)}
                aria-pressed={mine}
                disabled={!canInteract || pending}
                className={`relative min-h-12 w-full overflow-hidden rounded-xl border px-4 py-2 text-left disabled:opacity-100 ${mine ? "" : "border-line"}`}
                style={mine ? { borderColor: o.color } : undefined}
              >
                <span className="absolute inset-y-0 left-0" style={{ width: `${pct}%`, background: o.color, opacity: 0.13 }} />
                <span className="relative flex items-center gap-2">
                  {mine && <Check size={16} strokeWidth={3} aria-hidden />}
                  <span className="flex-1 text-body font-bold">{o.label}</span>
                  <span className="text-body font-bold tabular-nums">{c}명</span>
                </span>
              </button>
            );
          })}
        </div>

        <button onClick={() => setShowModal(true)} className="mt-2 flex min-h-11 w-full items-center justify-between gap-2 text-body-sm font-bold text-accent-strong">
          <span>{total}명 참여</span>
          <span className="flex items-center gap-1">명단 보기 <ChevronRight size={16} aria-hidden /></span>
        </button>
      </div>

      {/* 댓글 */}
      <div>
        <div className="mb-2 text-title-3 font-bold">댓글 {comments.length}</div>
        {comments.length === 0 ? (
          <div className="py-5 text-center text-caption text-faint">미정이거나 상황 공유할 게 있으면 댓글로 남겨보세요.</div>
        ) : (
          <div className="space-y-2">
            {comments.map((c) => (
              <div key={c.id} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-badge font-bold text-white" style={{ background: POSITION_COLOR[c.position1 as Position] ?? "#889" }}>{c.authorName.slice(0, 1)}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-body-sm font-bold [overflow-wrap:anywhere]">
                    {c.authorName}
                    {c.isManagerAuthor && <span className="inline-flex h-[18px] shrink-0 items-center rounded-full bg-tint px-2 text-badge font-bold text-accent-strong">{c.title ?? "운영진"}</span>}
                  </div>
                  <div className="mt-0.5 break-keep whitespace-pre-line text-body leading-relaxed text-fg [overflow-wrap:anywhere]">{c.body}</div>
                  <div className="flex items-center justify-between gap-2 text-caption text-muted">
                    <span>{timeago(c.createdAt)}</span>
                    {c.authorId === myMemberId && <button onClick={() => remove(c.id)} className="min-h-11 min-w-11 text-body-sm font-bold text-lose-tx">삭제</button>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 댓글 입력 */}
      {canInteract && (
        <div className="flex items-center gap-2 rounded-2xl border border-line bg-card px-2 py-1 soft-card">
          <input
            value={newC}
            onChange={(e) => setNewC(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) submit(); }}
            aria-label="댓글"
            placeholder="댓글을 남겨보세요…"
            className="min-h-11 min-w-0 flex-1 bg-transparent px-3 text-title-3"
          />
          <button aria-label="댓글 전송" onClick={submit} className="icon-button rounded-full bg-action text-white"><Send size={18} aria-hidden /></button>
        </div>
      )}

      {/* 명단 모달 */}
      {showModal && (
        <AttendModal groups={groups} onClose={() => setShowModal(false)} />
      )}
    </div>
  );
}

function AttendModal({ groups, onClose }: { groups: { going: Person[]; notGoing: Person[]; undecided: Person[]; noResponse: Person[] }; onClose: () => void }) {
  const [open, setOpen] = useState<Record<string, boolean>>({ 참석: true });
  const G: { k: string; list: Person[]; fixed?: boolean }[] = [
    { k: "참석", list: groups.going, fixed: true },
    { k: "불참", list: groups.notGoing },
    { k: "미정", list: groups.undecided },
    { k: "미응답", list: groups.noResponse },
  ];
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center" onClick={onClose}>
      <div className="w-full max-w-[360px] overflow-hidden rounded-2xl bg-card" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-divider px-4 py-2">
          <span className="text-body font-bold">참석 현황</span>
          <button onClick={onClose} aria-label="닫기" className="icon-button text-muted"><X size={20} aria-hidden /></button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-4 pb-4 pt-1">
          {G.map((g) => {
            const isOpen = g.fixed || open[g.k];
            return (
              <div key={g.k} className="pt-3">
                <button
                  onClick={() => !g.fixed && setOpen((s) => ({ ...s, [g.k]: !s[g.k] }))}
                  disabled={g.fixed}
                  aria-expanded={isOpen}
                  className="mb-2 flex min-h-11 w-full items-center gap-2"
                >
                  <span className="text-body-sm font-bold">{g.k}</span>
                  <span className="text-caption font-bold text-subtle">{g.list.length}명</span>
                  {!g.fixed && <ChevronDown size={15} className={`ml-auto text-subtle transition-transform ${isOpen ? "" : "-rotate-90"}`} />}
                </button>
                {isOpen && (
                  g.list.length === 0 ? (
                    <div className="pb-1 text-caption text-faint">없어요</div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2 min-[375px]:grid-cols-4">
                      {g.list.map((p, i) => (
                        <div key={i} className="rounded-xl border-[1.5px] bg-card px-1 py-2 text-center text-caption font-bold text-fg [overflow-wrap:anywhere]" style={{ borderColor: POSITION_COLOR[p.position1 as Position] ?? "#889" }}>
                          {p.name}
                        </div>
                      ))}
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function timeago(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "방금";
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  return `${Math.floor(h / 24)}일 전`;
}
