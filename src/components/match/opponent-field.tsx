"use client";

import { useState } from "react";

const UNSPECIFIED_OPPONENT = "상대팀 미정";

export function OpponentField({ defaultOpponent = "" }: { defaultOpponent?: string }) {
  const initiallyUnspecified = defaultOpponent === UNSPECIFIED_OPPONENT;
  const [opponent, setOpponent] = useState(initiallyUnspecified ? "" : defaultOpponent);
  const [unspecified, setUnspecified] = useState(initiallyUnspecified);
  const value = unspecified ? UNSPECIFIED_OPPONENT : opponent;

  return (
    <section className="rounded-2xl border border-borderblue bg-card p-4 soft-card">
      <input type="hidden" name="opponent" value={value} />
      <div className="mb-3 flex items-center justify-between">
        <div className="text-body font-bold text-fg">상대팀</div>
        <button
          type="button"
          aria-pressed={unspecified}
          onClick={() => setUnspecified((value) => !value)}
          className={`min-h-11 rounded-xl border px-3 text-body-sm font-bold transition-colors ${unspecified ? "border-accent bg-tint text-accent-strong" : "border-borderblue bg-card text-muted"}`}
        >
          상대팀 미정
        </button>
      </div>
      <input
        value={value}
        disabled={unspecified}
        onChange={(event) => setOpponent(event.target.value)}
        aria-label="상대팀"
        placeholder="상대팀을 입력하세요"
        className="input disabled:cursor-not-allowed disabled:bg-sunken disabled:text-subtle"
      />
    </section>
  );
}
