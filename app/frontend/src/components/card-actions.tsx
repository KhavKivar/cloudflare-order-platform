import type { LucideIcon } from "lucide-react";

type Action = { label: string; icon: LucideIcon; onClick: () => void };

export function CardActions({ actions }: { actions: Action[] }) {
  return (
    <div className="flex divide-x divide-border/60 border-t border-border/60">
      {actions.map(({ label, icon: Icon, onClick }) => (
        <button
          key={label}
          type="button"
          onClick={onClick}
          className="flex h-12 flex-1 items-center justify-center gap-2 text-sm font-bold text-primary touch-manipulation active:bg-muted"
        >
          <Icon className="size-4" />
          {label}
        </button>
      ))}
    </div>
  );
}
