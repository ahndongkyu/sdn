"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon } from "lucide-react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const isDark = mounted && theme === "dark";

  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Moon size={19} className="text-accent" />
      <div className="flex-1">
        <div className="text-body">다크 모드</div>
        <div className="text-caption text-muted">{isDark ? "어두운 화면" : "밝은 화면"}</div>
      </div>
      <button
        role="switch"
        aria-checked={isDark}
        onClick={() => setTheme(isDark ? "light" : "dark")}
        aria-label="다크 모드"
        className="icon-button group"
      >
        <span className="flex h-6 w-11 items-center rounded-full bg-muted p-0.5 group-aria-checked:bg-action">
          <span className="size-5 rounded-full bg-white shadow transition-transform group-aria-checked:translate-x-5" />
        </span>
      </button>
    </div>
  );
}
