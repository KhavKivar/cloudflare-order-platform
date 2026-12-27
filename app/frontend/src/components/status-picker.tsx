import { ChevronDown, Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

type ToggleProps = {
  label: string;
  className: string;
  isOpen: boolean;
  isUpdating: boolean;
  onToggle: () => void;
};

export function StatusToggle({ label, className, isOpen, isUpdating, onToggle }: ToggleProps) {
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      aria-label={`Estado: ${label}. Cambiar`}
      disabled={isUpdating}
      onClick={onToggle}
      className={cn(
        "flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold touch-manipulation active:opacity-70",
        className,
      )}
    >
      {label}
      {isUpdating ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <ChevronDown className={cn("size-4 transition-transform", isOpen && "rotate-180")} />
      )}
    </button>
  );
}

type OptionsProps<Status extends string> = {
  statuses: Status[];
  labels: Record<Status, string>;
  styles: Record<Status, string>;
  current: Status;
  disabled: boolean;
  onSelect: (status: Status) => void;
};

export function StatusOptions<Status extends string>({
  statuses,
  labels,
  styles,
  current,
  disabled,
  onSelect,
}: OptionsProps<Status>) {
  return (
    <div className={cn("grid gap-2", statuses.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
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
              ? cn("border-transparent", styles[status])
              : "border-border bg-card active:bg-muted disabled:opacity-50",
          )}
        >
          {labels[status]}
        </button>
      ))}
    </div>
  );
}
