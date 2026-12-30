"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Search, UserPlus, Pencil, Link2, Link2Off } from "lucide-react";
import { POSITION_BADGE, type Position } from "@/lib/mock";
import type { AdminMemberRow } from "@/lib/data/members";
import { PageHeader } from "@/components/ui/page-header";

const CHO = ["ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
const MERGE: Record<string, string> = { "ㄲ": "ㄱ", "ㄸ": "ㄷ", "ㅃ": "ㅂ", "ㅆ": "ㅅ", "ㅉ": "ㅈ" };
const INDEX = ["ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ", "ㅂ", "ㅅ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
const POSITIONS: ("all" | Position)[] = ["all", "FW", "MF", "DF", "GK"];
const LINK_FILTERS = [
  { value: "all", label: "전체" },
  { value: "linked", label: "연결됨" },
  { value: "unlinked", label: "미연결" },
] as const;

function chosung(name: string): string {
  const c = name.charCodeAt(0);
  if (c >= 0xac00 && c <= 0xd7a3) {
    const ch = CHO[Math.floor((c - 0xac00) / 588)];
    return MERGE[ch] ?? ch;
  }
  return "#";
}

export function MemberIndexList({ members }: { members: AdminMemberRow[] }) {
  const [q, setQ] = useState("");
  const [position, setPosition] = useState<"all" | Position>("all");
  const [linkFilter, setLinkFilter] = useState<(typeof LINK_FILTERS)[number]["value"]>("all");
  const listRef = useRef<HTMLDivElement>(null);
  const idxRef = useRef<HTMLDivElement>(null);

  const groups = useMemo(() => {
    const query = q.trim();
    const filtered = members
      .filter((m) => m.name.includes(query))
      .filter((m) => position === "all" || m.position1 === position)
      .filter((m) => linkFilter === "all" || (linkFilter === "linked" ? m.kakaoLinked : !m.kakaoLinked))
      .sort((a, b) => a.name.localeCompare(b.name, "ko"));
    const map = new Map<string, AdminMemberRow[]>();
    for (const m of filtered) {
      const c = chosung(m.name);
      (map.get(c) ?? map.set(c, []).get(c)!).push(m);
    }
    // INDEX 순서대로 정렬 (# 은 맨 뒤)
    return [...map.entries()].sort((a, b) => {
      const ia = INDEX.indexOf(a[0]);
      const ib = INDEX.indexOf(b[0]);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
  }, [linkFilter, members, position, q]);

  const initials = groups.map(([initial]) => initial);

  function jumpTo(initial: string) {
    const list = listRef.current;
    if (!list) return;
    const el = list.querySelector<HTMLElement>(`[data-cho="${initial}"]`);
    if (el) list.scrollTo({ top: el.offsetTop });
  }

  function scrubTo(clientY: number) {
    const idx = idxRef.current;
    if (!idx) return;
    const rect = idx.getBoundingClientRect();
    const i = Math.floor(((clientY - rect.top) / rect.height) * initials.length);
    const k = initials[Math.max(0, Math.min(initials.length - 1, i))];
    if (k) jumpTo(k);
  }

  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col gap-3">
      <div className="shrink-0">
        <PageHeader back="/more" title={<>회원 관리 <span className="font-medium text-muted">{members.length}</span></>} right={
          <Link href="/admin/members/new" className="flex min-h-11 items-center gap-1 rounded-xl bg-action px-4 text-body-sm font-bold text-white">
            <UserPlus size={16} aria-hidden /> 회원 등록
          </Link>
        } />
      </div>

      <div className="flex shrink-0 items-center gap-2 rounded-xl border border-line bg-card px-3">
        <Search size={18} aria-hidden className="text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="이름 검색" placeholder="이름 검색" className="min-h-11 min-w-0 flex-1 bg-transparent text-title-3 placeholder:text-subtle" />
      </div>

      <div role="group" aria-label="포지션 필터" className="grid shrink-0 grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))] gap-2">
        {POSITIONS.map((value) => {
          const active = position === value;
          const label = value === "all" ? "전체 포지션" : value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => setPosition(value)}
              className={`min-h-11 break-keep rounded-xl border text-body-sm font-bold ${active ? "border-panel bg-panel text-white" : "border-line bg-card text-muted"}`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div role="group" aria-label="카카오 연결 필터" className="grid shrink-0 grid-cols-3 gap-2">
        {LINK_FILTERS.map((filter) => {
          const active = linkFilter === filter.value;
          return (
            <button
              key={filter.value}
              type="button"
              aria-pressed={active}
              onClick={() => setLinkFilter(filter.value)}
              className={`min-h-11 rounded-xl border text-body-sm font-bold ${active ? "border-accent bg-tint text-accent-strong" : "border-line bg-card text-muted"}`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      <div className="relative flex-1 overflow-hidden rounded-2xl border border-line bg-card soft-card" style={{ minHeight: Math.max(240, initials.length * 44 + 2) }}>
        <div ref={listRef} className={`no-scrollbar absolute inset-0 overflow-y-auto ${initials.length > 1 ? "pr-11" : ""}`}>
          {groups.length === 0 ? (
            <div className="py-10 text-center text-body-sm text-subtle">검색 결과가 없어요.</div>
          ) : (
            groups.map(([c, list]) => (
              <div key={c} data-cho={c}>
                <div className="sticky top-0 z-[1] border-b border-divider bg-sunken px-4 py-1 text-caption font-bold text-muted">{c}</div>
                {list.map((m) => {
                  const badge = POSITION_BADGE[m.position1];
                  return (
                    <Link key={m.id} href={`/members/${m.id}/edit`} className="flex min-h-14 items-center gap-3 border-b border-divider px-3 py-3 last:border-b-0">
                      <span className="w-9 shrink-0 rounded-lg py-1 text-center text-caption font-bold" style={{ background: badge.bg, color: badge.fg }}>{m.position1}</span>
                      <div className="min-w-0 flex-1">
                        <div className="text-body font-bold text-fg [overflow-wrap:anywhere]">{m.name}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption font-medium">
                          {m.title && <span className="rounded-lg bg-tint px-2 py-0.5 text-accent-strong [overflow-wrap:anywhere]">{m.title}</span>}
                          <span className={`inline-flex items-center gap-1 ${m.kakaoLinked ? "text-accent-strong" : "text-muted"}`}>
                            {m.kakaoLinked ? <Link2 size={14} aria-hidden /> : <Link2Off size={14} aria-hidden />}
                            {m.kakaoLinked ? "카카오 연결" : "미연결"}
                          </span>
                        </div>
                      </div>
                      <Pencil size={16} className="shrink-0 text-muted" aria-hidden />
                    </Link>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {initials.length > 1 && (
          <div
            role="group"
            aria-label="초성으로 이동"
            ref={idxRef}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); scrubTo(e.clientY); }}
            onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) scrubTo(e.clientY); }}
            className="absolute inset-y-0 right-0 flex w-11 touch-none select-none flex-col bg-card shadow-[-1px_0_0_var(--sdn-divider)]"
          >
            {initials.map((k) => (
              <button
                key={k}
                type="button"
                aria-label={`${k} 회원으로 이동`}
                onClick={() => jumpTo(k)}
                className="flex min-h-11 flex-1 items-center justify-center text-body-sm font-bold text-accent-strong"
              >
                {k}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
