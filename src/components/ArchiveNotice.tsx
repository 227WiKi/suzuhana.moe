import { TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

/** A permanent note about the archive itself, such as a backup with gaps. */
export default function ArchiveNotice({ children, className }: { children: string; className?: string }) {
  return (
    <div
      role="note"
      className={cn(
        "flex items-start gap-3 rounded-2xl border border-amber-200/90 bg-amber-50/90 px-4 py-3 text-sm leading-6 text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/35 dark:text-amber-200",
        className,
      )}
    >
      {/* 4px down centres the 16px icon on the first 24px line. */}
      <TriangleAlert aria-hidden="true" className="mt-1 size-4 shrink-0" />
      <p className="min-w-0 text-pretty">{children}</p>
    </div>
  );
}
