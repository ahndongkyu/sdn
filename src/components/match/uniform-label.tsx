import { UNIFORM_SWATCH } from "@/lib/uniforms";

/** 경기에 입고 올 유니폼: 색 점 + 이름. 유니폼이 정해지지 않았으면 아무것도 그리지 않는다. */
export function UniformLabel({ uniform, className = "" }: { uniform: string | null; className?: string }) {
  if (!uniform) return null;
  const swatch = UNIFORM_SWATCH[uniform];
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      {swatch && <span aria-hidden className="size-3 shrink-0 rounded-full border border-line" style={{ background: swatch }} />}
      {uniform} 유니폼
    </span>
  );
}
