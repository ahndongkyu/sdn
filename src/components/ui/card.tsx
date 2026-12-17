import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";

// 기본 카드: 모서리 16 · 안쪽 16(큰 카드 20) · 테두리 한 색
type CardProps<T extends ElementType> = {
  as?: T;
  padding?: "md" | "lg" | "none";
  className?: string;
  children: ReactNode;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "className" | "children">;

export function Card<T extends ElementType = "section">({ as, padding = "md", className = "", children, ...rest }: CardProps<T>) {
  const Tag: ElementType = as ?? "section";
  const pad = padding === "none" ? "" : padding === "lg" ? "p-5" : "p-4";
  return <Tag className={`block rounded-2xl border border-line bg-card soft-card ${pad} ${className}`} {...rest}>{children}</Tag>;
}
