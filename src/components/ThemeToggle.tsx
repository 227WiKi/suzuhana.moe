"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

const subscribeToHydration = () => () => undefined;

export default function ThemeToggle({ className = "" }: { className?: string }) {
  const mounted = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const { resolvedTheme, setTheme } = useTheme();
  const ready = mounted && Boolean(resolvedTheme);
  const isDarkMode = resolvedTheme === "dark";
  const themeLabel = isDarkMode ? "切换到浅色模式" : "切换到深色模式";

  return (
    <button
      type="button"
      disabled={!ready}
      onClick={() => setTheme(isDarkMode ? "light" : "dark")}
      className={`icon-control touch-target rounded-full text-muted-foreground transition-colors hover:bg-muted ${className}`}
      title={ready ? themeLabel : undefined}
      aria-label={ready ? themeLabel : "切换主题"}
    >
      {/* next-themes sets the root class before hydration. */}
      <Sun size={16} aria-hidden="true" className="hidden [.dark_&]:block" />
      <Moon size={16} aria-hidden="true" className="[.dark_&]:hidden" />
    </button>
  );
}
