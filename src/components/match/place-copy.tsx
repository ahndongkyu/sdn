"use client";

import { MapPin, Copy } from "lucide-react";
import { toast } from "@/lib/toast";

// 장소 탭 → 주소 클립보드 복사 (홈 다음경기)
export function PlaceCopy({ place, address }: { place: string; address: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      toast("주소가 복사됐어요");
    } catch {
      toast("복사에 실패했어요");
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`${place} 주소 복사`}
      className="inline-flex min-h-11 min-w-0 max-w-full items-center gap-1.5 rounded-2xl bg-sunken px-3 py-2 text-left text-body-sm font-medium text-copy"
    >
      <MapPin size={14} className="shrink-0 text-muted" aria-hidden /><span className="min-w-0 break-keep [overflow-wrap:anywhere]">{place}</span>
      <Copy size={12} className="shrink-0 text-muted" aria-hidden />
    </button>
  );
}
