"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import { archiveTransition } from "@/lib/archive-motion";
import { FrozenRouter } from "./FrozenRouter";

const keepJsAnimation = () => {};

export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const direction = pathname.endsWith("/media") ? 1 : -1;
  const reduced = useReducedMotion();
  const variants = {
    enter: (direction: number) => ({ opacity: 0, ...(reduced ? {} : { x: direction > 0 ? "100%" : "-100%" }) }),
    center: { opacity: 1, ...(reduced ? {} : { x: 0 }), transition: archiveTransition("slow", reduced) },
    exit: (direction: number) => ({
      opacity: 0,
      ...(reduced ? {} : { x: direction > 0 ? "-100%" : "100%" }),
      transition: archiveTransition("slow", reduced, true),
    }),
  };

  return (
    <div className="grid grid-cols-1 grid-rows-1 w-full overflow-hidden relative">
      <AnimatePresence custom={direction} initial={false}>
        <motion.div
          key={pathname}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          // Any onUpdate makes framer drive opacity from its own frame loop
          // instead of a Web Animation. The Web Animation could finish a frame
          // before framer wrote the final value, so both pages blinked back to
          // their starting opacity at the end of the slide.
          onUpdate={keepJsAnimation}
          className="row-start-1 col-start-1 w-full h-full"
        >
          <FrozenRouter>{children}</FrozenRouter>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
