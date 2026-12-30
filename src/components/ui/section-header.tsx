import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

// 묶음 제목 (title-3) + 오른쪽 링크
export function SectionHeader({ title, href, action, extra, as: Tag = "h2" }: { title: ReactNode; href?: string; action?: string; extra?: ReactNode; as?: "h2" | "h3" }) {
  return (
    <div className="flex min-h-6 items-center justify-between gap-3">
      <Tag className="text-title-3 font-bold text-fg">{title}</Tag>
      {href && action ? <TextLink href={href}>{action}</TextLink> : extra}
    </div>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-end gap-1 text-body-sm font-bold text-accent-strong">
      {children}<ChevronRight size={14} aria-hidden />
    </Link>
  );
}
