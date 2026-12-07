import { Check } from "lucide-react";

export default function XiaohongshuVerifiedBadge({ verified }: { verified?: boolean }) {
  if (verified !== true) return null;

  return (
    <span role="img" aria-label="已认证" title="已认证" className="grid size-[0.75em] shrink-0 place-items-center rounded-full bg-accent text-background">
      <Check aria-hidden="true" strokeWidth={3} className="size-[70%]" />
    </span>
  );
}
