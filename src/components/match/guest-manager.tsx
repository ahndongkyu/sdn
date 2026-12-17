"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { addGuest, deleteGuest } from "@/lib/actions/guests";
import { toast } from "@/lib/toast";
import { POSITION_BADGE, type Position } from "@/lib/mock";

type Guest = { id: string; name: string; position1: Position };
const POS = ["FW", "MF", "DF", "GK"];

export function GuestManager({ matchId, guests }: { matchId: string; guests: Guest[] }) {
  const [name, setName] = useState("");
  const [pos, setPos] = useState("MF");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  return (
    <div>
      <div className="mb-2 flex items-baseline gap-2"><h2 className="text-title-3 font-bold text-fg">용병</h2><span className="text-body-sm text-muted">{guests.length}명 · 추가·삭제는 바로 저장돼요</span></div>

      {guests.length > 0 && (
        <div className="mb-2 overflow-hidden rounded-2xl border border-line bg-card">
          {guests.map((g) => {
            const badge = POSITION_BADGE[g.position1];
            return (
              <div key={g.id} className="flex min-h-14 items-center gap-3 border-b border-divider py-1 pl-4 pr-1 last:border-0">
                <span className="inline-flex h-[22px] w-8 shrink-0 items-center justify-center rounded-lg text-badge font-bold" style={{ background: badge.bg, color: badge.fg }}>{g.position1}</span>
                <span className="min-w-0 flex-1 truncate text-body font-bold text-fg">{g.name}</span>
                <button onClick={() => { if (!window.confirm(`${g.name} 용병을 삭제하시겠습니까?`)) return; start(async () => { setError(""); try { const result = await deleteGuest(matchId, g.id); if (!result.ok) { setError(result.message); return; } toast(result.message); } catch { setError("삭제 결과를 확인하지 못했어요. 명단을 다시 확인해주세요."); } }); }} disabled={pending} aria-label={`${g.name} 용병 삭제`} className="flex min-h-11 min-w-11 items-center justify-center">
                  <Trash2 size={17} className="text-muted" aria-hidden />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {error && <p role="alert" className="mb-3 text-body-sm text-danger">{error}</p>}
      <div className="flex items-center gap-2">
        <input
          aria-label="용병 이름"
          disabled={pending}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="용병 이름"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-card px-3 text-body placeholder:text-subtle"
        />
        <select
          aria-label="용병 포지션"
          disabled={pending}
          value={pos}
          onChange={(e) => setPos(e.target.value)}
          className="min-h-11 w-16 shrink-0 appearance-none rounded-xl border border-line bg-card px-3 text-body outline-none"
        >
          {POS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <button
          disabled={!name.trim() || pending}
          aria-label="용병 추가"
          onClick={() => start(async () => { setError(""); try { const result = await addGuest(matchId, name, pos); if (!result.ok) { setError(result.message); return; } toast(result.message); setName(""); } catch { setError("저장 결과를 확인하지 못했어요. 입력은 유지되니 명단을 확인해주세요."); } })}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-white disabled:bg-sunken disabled:text-muted"
        >
          <Plus size={18} aria-hidden />
        </button>
      </div>
    </div>
  );
}
