"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Check, Lock, Search } from "lucide-react";
import { addManagerTitle, removeManagerTitle, setMemberTitle } from "@/lib/actions/titles";
import { setMemberRole } from "@/lib/actions/members";
import { toast } from "@/lib/toast";
import { ROLE_LABEL } from "@/lib/roles";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { ManagerTitle } from "@/lib/data/titles";

export type StaffRow = { id: string; name: string; role: "manager" | "operator"; title: string | null };
export type Candidate = { id: string; name: string; position1: string };

// 운영진 관리: 운영진은 조회만, 운영자 이상은 운영진 추가·해제와 직책 지정, 운영자 지정·해제는 관리자만.
export function ManagerTitles({ titles, staff, candidates, canEdit, isAdmin }: {
  titles: ManagerTitle[]; staff: StaffRow[]; candidates: Candidate[]; canEdit: boolean; isAdmin: boolean;
}) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [picking, setPicking] = useState(false);
  const [q, setQ] = useState("");
  const [label, setLabel] = useState("");
  const [pending, start] = useTransition();

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return kw ? candidates.filter((c) => c.name.toLowerCase().includes(kw)) : candidates;
  }, [candidates, q]);

  const run = (fn: () => Promise<{ ok: boolean; message?: string }>, done: string) => {
    start(async () => {
      const r = await fn();
      toast(r.ok ? done : (r.message ?? "변경하지 못했어요"));
      if (r.ok) router.refresh();
    });
  };

  const promote = (c: Candidate) => {
    if (!window.confirm(`${c.name} 님을 운영진으로 추가할까요?`)) return;
    run(() => setMemberRole(c.id, "manager"), `${c.name} 님을 운영진으로 추가했어요`);
    setPicking(false);
    setQ("");
  };
  const demote = (m: StaffRow) => {
    if (!window.confirm(`${m.name} 님을 일반 회원으로 바꿀까요? 직책도 함께 해제돼요.`)) return;
    run(() => setMemberRole(m.id, "member"), `${m.name} 님을 일반 회원으로 바꿨어요`);
  };
  const changeRole = (m: StaffRow, role: "manager" | "operator") => {
    if (role === m.role) return;
    if (!window.confirm(`${m.name} 님을 ${ROLE_LABEL[role]}(으)로 바꿀까요?`)) return;
    run(() => setMemberRole(m.id, role), `${m.name} 님이 ${ROLE_LABEL[role]}(이)가 됐어요`);
  };
  const assign = (memberId: string, title: string) => {
    start(async () => { await setMemberTitle(memberId, title || null); toast("직책이 변경됐어요"); router.refresh(); });
  };
  const addTitle = () => {
    const l = label.trim();
    if (!l) return;
    start(async () => { await addManagerTitle(l); setLabel(""); setAdding(false); router.refresh(); });
  };
  const removeTitle = (id: string, lb: string) => {
    if (!window.confirm(`'${lb}' 직책을 삭제할까요? (지정된 회원도 해제돼요)`)) return;
    start(async () => { await removeManagerTitle(id); router.refresh(); });
  };

  // 운영자는 운영자 계정을 바꿀 수 없다
  const editable = (m: StaffRow) => canEdit && (isAdmin || m.role === "manager");

  return (
    <div className="space-y-6">
      {/* 운영진 명단 */}
      <section>
        <div className="mb-2 flex min-h-11 items-center justify-between">
          <h2 className="text-title-3 font-bold text-fg">
            운영진 <span className="text-body-sm font-medium text-muted">{staff.length}명</span>
          </h2>
          {canEdit && (
            <button
              type="button"
              onClick={() => setPicking((v) => !v)}
              aria-expanded={picking}
              className="flex min-h-11 items-center gap-1 rounded-xl bg-accent px-4 text-body-sm font-bold text-white"
            >
              <Plus size={15} aria-hidden /> 운영진 추가
            </button>
          )}
        </div>

        {picking && (
          <div className="mb-3 rounded-2xl border border-line bg-card p-3 soft-card">
            <div className="flex items-center gap-2 rounded-xl border border-line bg-bg px-3">
              <Search size={16} className="text-subtle" aria-hidden />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="회원 이름 검색"
                className="min-h-11 w-full bg-transparent text-body-sm outline-none placeholder:text-subtle"
              />
            </div>
            <div className="mt-2 max-h-64 overflow-y-auto">
              {filtered.length === 0 ? (
                <div className="py-4 text-center text-body-sm text-subtle">추가할 회원이 없어요.</div>
              ) : (
                filtered.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={pending}
                    onClick={() => promote(c)}
                    className="flex min-h-12 w-full items-center gap-3 rounded-xl px-2 text-left hover:bg-sunken"
                  >
                    <Avatar size={28} />
                    <span className="flex-1 text-body font-medium text-fg">{c.name}</span>
                    <span className="text-caption text-muted">{c.position1}</span>
                    <Plus size={16} className="text-accent" aria-hidden />
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-line bg-card soft-card">
          {staff.length === 0 ? (
            <div className="px-4 py-6 text-center text-body-sm text-subtle">운영진이 없어요.</div>
          ) : (
            staff.map((m, i) => (
              <div key={m.id} className={`flex min-h-14 items-center gap-3 px-4 py-3 ${i < staff.length - 1 ? "border-b border-divider" : ""}`}>
                <Avatar size={32} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-body font-bold text-fg">{m.name}</span>
                    {!editable(m) && m.title && <Badge tone="accent">{m.title}</Badge>}
                  </div>
                  {canEdit && isAdmin ? (
                    <select
                      value={m.role}
                      disabled={pending}
                      onChange={(e) => changeRole(m, e.target.value as "manager" | "operator")}
                      aria-label={`${m.name} 권한`}
                      className="mt-0.5 bg-transparent text-caption font-medium text-muted"
                    >
                      <option value="manager">운영진</option>
                      <option value="operator">운영자</option>
                    </select>
                  ) : (
                    <div className="text-caption text-muted">{ROLE_LABEL[m.role]}</div>
                  )}
                </div>
                {editable(m) && (
                  <>
                    <select
                      value={m.title ?? ""}
                      disabled={pending}
                      onChange={(e) => assign(m.id, e.target.value)}
                      aria-label={`${m.name} 직책`}
                      className="min-h-9 rounded-lg border border-line bg-card px-2 text-body-sm text-fg"
                    >
                      <option value="">직책 없음</option>
                      {titles.map((t) => <option key={t.id} value={t.label}>{t.label}</option>)}
                    </select>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => demote(m)}
                      aria-label={`${m.name} 운영진 해제`}
                      className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-xl text-subtle"
                    >
                      <X size={18} aria-hidden />
                    </button>
                  </>
                )}
              </div>
            ))
          )}
        </div>

        {!canEdit && (
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-sunken px-3 py-3 text-body-sm text-muted">
            <Lock size={14} aria-hidden /> 운영진 추가·해제와 직책 지정은 관리자·운영자만 할 수 있어요.
          </p>
        )}
      </section>

      {/* 직책 목록 */}
      {canEdit && (
        <section>
          <div className="mb-2 flex min-h-11 items-center justify-between">
            <h2 className="text-title-3 font-bold text-fg">직책 목록</h2>
            <button type="button" onClick={() => setAdding((v) => !v)} className="flex min-h-11 items-center gap-1 px-1 text-body-sm font-bold text-accent">
              <Plus size={15} aria-hidden /> 직책 추가
            </button>
          </div>
          <div className="rounded-2xl border border-line bg-card p-4 soft-card">
            {adding && (
              <div className="mb-3 flex gap-2">
                <input
                  autoFocus
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) addTitle(); }}
                  placeholder="예: 감독, 총무, 주장"
                  className="input flex-1"
                />
                <button type="button" onClick={addTitle} aria-label="직책 추가" className="flex min-h-11 shrink-0 items-center rounded-xl bg-accent px-4 text-white"><Check size={16} /></button>
              </div>
            )}
            {titles.length === 0 ? (
              <div className="py-1 text-center text-body-sm text-subtle">직책을 추가해보세요 (감독·총무·주장 등)</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {titles.map((t) => (
                  <span key={t.id} className="flex h-9 items-center gap-1 rounded-full bg-tint pl-3 pr-1 text-body-sm font-bold text-accent-strong">
                    {t.label}
                    <button type="button" onClick={() => removeTitle(t.id, t.label)} aria-label={`${t.label} 삭제`} className="flex size-7 items-center justify-center rounded-full text-accent-strong/60">
                      <X size={13} aria-hidden />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <p className="mt-3 text-caption text-muted">직책은 이름 옆에 표시만 돼요. 할 수 있는 일은 권한(운영진·운영자)에 따라 정해져요.</p>
          </div>
        </section>
      )}
    </div>
  );
}
