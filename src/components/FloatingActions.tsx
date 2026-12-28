"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { ARCHIVE_SCROLL_TO_TOP_EVENT } from "@/lib/ui-events";
import ThemeToggle from "./ThemeToggle";

export default function FloatingActions() {
  const [showTopBtn, setShowTopBtn] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  // The homepage header has its own toggle at every width.
  const isHome = usePathname() === "/";
  const topLabel = "返回顶部";

  useEffect(() => {
    const handleScroll = () => setShowTopBtn(window.scrollY > 300);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    const event = new Event(ARCHIVE_SCROLL_TO_TOP_EVENT, { cancelable: true });
    const shouldUseWindowFallback = window.dispatchEvent(event);
    if (shouldUseWindowFallback) {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    }
  };

  return (
    <div className="pointer-events-none fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom,0px))] right-6 z-50 flex flex-col gap-3 lg:bottom-6">
      {isHome ? null : (
        <div className="hidden lg:flex">
          <ThemeToggle className="pointer-events-auto border border-border bg-card shadow-sm" />
        </div>
      )}

      <div className={showTopBtn ? "flex" : "hidden lg:flex"} inert={!showTopBtn}>
        <button
          type="button"
          onClick={scrollToTop}
          className={`group/top icon-control touch-target rounded-full border border-border bg-card text-muted-foreground shadow-sm transition-all hover:bg-muted hover:text-foreground motion-safe:active:scale-95 ${showTopBtn ? "pointer-events-auto opacity-100 translate-y-0" : "opacity-0 motion-safe:translate-y-10 duration-(--archive-motion-fast-exit) ease-(--archive-motion-exit)"}`}
          title={topLabel}
          aria-label={topLabel}
        >
          <ArrowUp size={16} aria-hidden="true" className="transition-transform duration-(--archive-motion-base) motion-safe:group-hover/top:-translate-y-0.5 motion-safe:group-focus-visible/top:-translate-y-0.5" />
        </button>
      </div>
    </div>
  );
}
