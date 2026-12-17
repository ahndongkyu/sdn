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
      className="inline-flex min-w-0 items-center gap-1 text-body-sm text-muted"
    >
      <MapPin size={14} className="shrink-0 text-accent" aria-hidden /> <span className="truncate">{place}</span>
      <Copy size={12} className="shrink-0 text-muted" aria-hidden />
    </button>
  );
}
