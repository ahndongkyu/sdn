"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, CalendarDays, Users, BarChart3, Menu } from "lucide-react";

const tabs = [
  { href: "/", label: "홈", icon: Home, exact: true },
  { href: "/matches", label: "일정", icon: CalendarDays },
  { href: "/members", label: "멤버", icon: Users },
  { href: "/stats", label: "기록", icon: BarChart3 },
  { href: "/more", label: "더보기", icon: Menu },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="glass-nav sticky bottom-0 z-20">
      <ul className="mx-auto flex max-w-[480px] items-center px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {tabs.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href} className="flex-1">
              <Link href={href} className="flex flex-col items-center gap-1 py-2" aria-current={active ? "page" : undefined}>
                <Icon size={22} className={active ? "text-accent-strong" : "text-muted"} strokeWidth={active ? 2.4 : 2} />
                <span className={`text-caption ${active ? "font-bold text-accent-strong" : "font-medium text-muted"}`}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
