"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { POSITION_BADGE, POSITION_LABEL, DETAIL_POSITION_LABEL, type Position } from "@/lib/mock";
import type { MemberRow } from "@/lib/data/members";
import { Avatar } from "@/components/ui/avatar";

const ORDER: Position[] = ["FW", "MF", "DF", "GK"];

export function MemberList({ members }: { members: MemberRow[] }) {
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    if (!kw) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(kw) ||
        m.position1.toLowerCase().includes(kw) ||
        POSITION_LABEL[m.position1].includes(kw),
    );
  }, [members, q]);

  const grouped = ORDER.map((pos) => ({ pos, list: filtered.filter((m) => m.position1 === pos) })).filter((g) => g.list.length > 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-xl border border-line bg-card px-3">
        <Search size={16} className="text-subtle" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="이름·포지션 검색"
          aria-label="이름·포지션 검색"
          className="min-h-11 min-w-0 flex-1 bg-transparent text-title-3 placeholder:text-subtle"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-line bg-card soft-card px-4 py-10 text-center text-body-sm text-muted">검색 결과가 없어요.</div>
      ) : (
        grouped.map(({ pos, list }) => {
          const badge = POSITION_BADGE[pos];
          return (
            <div key={pos}>
              <div className="mb-2 flex items-baseline gap-2"><h2 className="text-title-3 font-bold text-fg">{POSITION_LABEL[pos]}</h2><span className="text-caption text-muted">{list.length}명</span></div>
              <div className="overflow-hidden rounded-2xl border border-line bg-card soft-card">
                {list.map((m, i) => (
                  <Link key={m.id} href={`/members/${m.id}`} className={`flex min-h-14 items-center gap-3 px-4 py-3 ${i < list.length - 1 ? "border-b border-divider" : ""}`}>
                    <Avatar size={34} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-body font-bold text-fg">{m.name}</span>
                        {m.title && <span className="inline-flex h-[22px] shrink-0 items-center rounded-full bg-tint px-2 text-badge font-bold text-accent-strong">{m.title}</span>}
                      </div>
                      <div className="text-caption text-muted">
                        {m.position2 ? `${m.position2} · ${DETAIL_POSITION_LABEL[m.position2] ?? ""}`.replace(/ · $/, "") : "상세 포지션 미설정"}
                      </div>
                    </div>
                    <span className="inline-flex h-[22px] w-8 shrink-0 items-center justify-center rounded-lg text-badge font-bold" style={{ background: badge.bg, color: badge.fg }}>{m.position1}</span>
                  </Link>
                ))}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
