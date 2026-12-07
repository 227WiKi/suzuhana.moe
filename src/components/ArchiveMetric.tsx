import type { LucideIcon } from "lucide-react";

export default function ArchiveMetric({ Icon, label, value, definition }: {
  Icon: LucideIcon;
  label: string;
  value: string;
  definition?: boolean;
}) {
  const className = "inline-flex items-center gap-1 whitespace-nowrap text-xs font-normal tabular-nums text-muted-foreground";
  const icon = <Icon size={14} aria-hidden="true" />;

  if (definition) {
    return (
      <div className={className}>
        <dt className="contents">{icon}<span className="sr-only">{label}</span></dt>
        <dd>{value}</dd>
      </div>
    );
  }

  return (
    <span className={className}>
      {icon}
      <span className="sr-only">{label} </span>
      {value}
    </span>
  );
}
