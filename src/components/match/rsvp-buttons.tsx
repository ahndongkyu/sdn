"use client";

import { useOptimistic, useTransition } from "react";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { setAttendance } from "@/lib/actions/matches";
import type { AttendStatus } from "@/lib/data/matches";
import { toast } from "@/lib/toast";

const OPTIONS: { value: AttendStatus; label: string; background: string }[] = [
  { value: "going", label: "참석", background: "var(--vote-going)" },
  { value: "undecided", label: "미정", background: "var(--vote-draw)" },
  { value: "notGoing", label: "불참", background: "var(--vote-lose)" },
];

export function useRsvp(matchId: string, current: AttendStatus | null, canVote = true) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [mine, setMine] = useOptimistic(current);

  function vote(value: AttendStatus) {
    if (!canVote || pending || value === mine) return;
    start(async () => {
      setMine(value);
      try {
        const result = await setAttendance(matchId, value);
        toast(result.message);
        if (result.ok) router.refresh();
      } catch {
        toast("참석 여부를 저장하지 못했어요. 다시 시도해주세요.");
      }
    });
  }

  return { mine, vote, disabled: !canVote || pending };
}

export function RsvpButtons({ mine, vote, disabled }: ReturnType<typeof useRsvp>) {
  return (
    <div className="flex gap-2" role="group" aria-label="이번 경기 참석 투표">
      {OPTIONS.map(({ value, label, background }) => {
        const active = mine === value;
        return (
          <button
            key={value}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() => vote(value)}
            className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl bg-sunken text-body font-bold text-muted disabled:opacity-60"
            style={active ? { background, color: "#fff" } : undefined}
          >
            {active && <Check size={16} strokeWidth={3} aria-hidden />}
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function DetailRsvp({ matchId, current }: { matchId: string; current: AttendStatus | null }) {
  const rsvp = useRsvp(matchId, current);
  return <RsvpButtons {...rsvp} />;
}
