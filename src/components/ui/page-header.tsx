import Link from "next/link";
import { ArrowLeft, X } from "lucide-react";
import type { ReactNode } from "react";

// 탭 페이지 제목은 title-1, 뒤로가기·닫기 화면 제목은 title-2.
// 입력 화면(작성·수정·등록)은 close로 ✕, 나머지 하위 화면은 ←.
export function PageHeader({ title, back, close, backLabel, right, description }: {
  title: ReactNode; back?: string; close?: boolean; backLabel?: string; right?: ReactNode; description?: ReactNode;
}) {
  const Icon = close ? X : ArrowLeft;
  return (
    <header>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-1">
          {back && (
            <Link href={back} aria-label={backLabel ?? (close ? "닫기" : "뒤로")} className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-xl text-fg">
              <Icon size={22} aria-hidden />
            </Link>
          )}
          <h1 className={`truncate font-bold text-fg ${back ? "text-title-2" : "text-title-1"}`}>{title}</h1>
        </div>
        {right && <div className="flex shrink-0 items-center gap-2">{right}</div>}
      </div>
      {description && <p className="text-body-sm text-muted">{description}</p>}
    </header>
  );
}
