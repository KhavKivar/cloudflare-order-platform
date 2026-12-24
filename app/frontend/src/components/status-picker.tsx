import { ChevronDown, Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

type StatusConfig = { label: string; className: string };

export function StatusBadge({ label, className }: StatusConfig) {
  return (
    <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-bold", className)}>{label}</span>
  );
}

type ToggleProps = { status: StatusConfig; isOpen: boolean; isUpdating: boolean; onToggle: () => void };

export function StatusToggle({ status, isOpen, isUpdating, onToggle }: ToggleProps) {
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      aria-label={`Estado: ${status.label}. Cambiar`}
      disabled={isUpdating}
      onClick={onToggle}
      // relative: queda por encima del área que abre la tarjeta.
      className={cn(
        "relative flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold touch-manipulation active:opacity-70",
        status.className,
      )}
    >
      {status.label}
      {isUpdating ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <ChevronDown className={cn("size-4 transition-transform", isOpen && "rotate-180")} />
      )}
    </button>
  );
}

type StripProps<Status extends string> = {
  statuses: Status[];
  config: Record<Status, StatusConfig>;
  current: string;
  disabled: boolean;
  onSelect: (status: Status) => void;
};

export function StatusStrip<Status extends string>({
  statuses,
  config,
  current,
  disabled,
  onSelect,
}: StripProps<Status>) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {statuses.map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={status === current}
          disabled={disabled || status === current}
          onClick={() => onSelect(status)}
          className={cn(
            "h-11 rounded-xl border text-sm font-bold touch-manipulation",
            status === current
              ? cn("border-transparent", config[status].className)
              : "border-border bg-card text-foreground active:bg-muted disabled:opacity-50",
          )}
        >
          {config[status].label}
        </button>
      ))}
    </div>
  );
}
