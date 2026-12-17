import type { ReactNode } from "react";

export function MatchCode({ children }: { children: ReactNode }) {
  return <span className="text-body-sm font-bold text-subtle">{children}</span>;
}
