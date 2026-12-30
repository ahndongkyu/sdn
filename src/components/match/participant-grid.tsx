import { CircleCheck } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";

type Participant = { id: string; name: string; number: number | null; badgeBg: string; badgeFg: string };

export function ParticipantGrid({ participants, guests }: { participants: Participant[]; guests: { id: string; name: string }[] }) {
  return <div className="grid grid-cols-2 gap-2">
    {participants.map(p => <div key={p.id} className="flex items-center gap-2 rounded-xl border border-divider bg-card px-2 py-2 min-[375px]:px-3">
      {p.number != null ? <div className="flex size-7 shrink-0 items-center justify-center rounded-full text-caption" style={{ background: p.badgeBg, color: p.badgeFg }}>{p.number}</div> : <Avatar size={28} />}
      <span className="min-w-0 flex-1 text-body-sm [overflow-wrap:anywhere]">{p.name}</span><CircleCheck size={16} className="shrink-0 text-win" aria-hidden />
    </div>)}
    {guests.map(g => <div key={g.id} className="flex items-center gap-2 rounded-xl border border-dashed border-line bg-card px-2 py-2 min-[375px]:px-3"><Avatar size={28} guest /><span className="min-w-0 flex-1 text-body-sm [overflow-wrap:anywhere]">{g.name} <small className="text-muted">용병</small></span><CircleCheck size={16} className="shrink-0 text-win" aria-hidden /></div>)}
  </div>;
}
