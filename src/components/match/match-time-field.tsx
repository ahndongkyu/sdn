"use client";

import { useState } from "react";

export function MatchTimeField({ defaultTime }: { defaultTime?: string | null }) {
  const [time, setTime] = useState(defaultTime || "08:00");
  const [unspecified, setUnspecified] = useState(!defaultTime);

  return (
    <div className="min-w-0">
      <input type="hidden" name="match_time" value={unspecified ? "" : time} />
      <div className="flex min-w-0 items-center gap-2">
        <input
          type="time"
          lang="en-GB"
          value={time}
          disabled={unspecified}
          onChange={(event) => setTime(event.target.value)}
          aria-label="경기 시간"
          className="input schedule-native-input min-w-0 flex-1 font-medium tabular-nums disabled:cursor-not-allowed disabled:bg-sunken disabled:text-subtle"
        />
        <button
          type="button"
          aria-pressed={unspecified}
          onClick={() => setUnspecified((value) => !value)}
          className={`min-h-11 shrink-0 rounded-xl border px-3 text-body-sm font-bold transition-colors ${unspecified ? "border-accent bg-tint text-accent-strong" : "border-borderblue bg-card text-muted"}`}
        >
          시간 미정
        </button>
      </div>
    </div>
  );
}
