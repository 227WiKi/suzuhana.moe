"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { archiveTransition } from "@/lib/archive-motion";

interface FilteredArchiveResultsProps {
  children: ReactNode;
  filterKey: string;
  className?: string;
}

export default function FilteredArchiveResults({
  children,
  filterKey,
  className,
}: FilteredArchiveResultsProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence initial={false} mode="wait">
      <motion.div
        key={filterKey}
        initial={{ opacity: 0, ...(prefersReducedMotion ? {} : { y: 10, scale: 0.992 }) }}
        animate={{ opacity: 1, ...(prefersReducedMotion ? {} : { y: 0, scale: 1 }), transition: archiveTransition("base", prefersReducedMotion) }}
        exit={{ opacity: 0, ...(prefersReducedMotion ? {} : { y: -6, scale: 0.992 }), transition: archiveTransition("base", prefersReducedMotion, true) }}
        className={cn("w-full", className)}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
