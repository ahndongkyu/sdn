"use client";

import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";

export function SeasonSelector({ seasons, current }: { seasons: number[]; current: number }) {
  const router = useRouter();
  return (
    <div className="relative inline-flex items-center">
      <select
        value={current}
        onChange={(e) => router.push(`/stats?season=${e.target.value}`)}
        aria-label="시즌 선택"
        className="min-h-11 appearance-none rounded-xl border border-line bg-card pl-3 pr-7 text-title-3 text-muted"
      >
        {seasons.map((y) => (
          <option key={y} value={y}>
            {y} 시즌
          </option>
        ))}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-2.5 text-subtle" />
    </div>
  );
}
