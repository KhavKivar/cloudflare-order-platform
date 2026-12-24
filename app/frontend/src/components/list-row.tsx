import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type Props = {
  title: string;
  detail: string;
  amount?: string;
  badge?: { label: string; className: string };
  leading?: ReactNode;
  pressed?: boolean;
  onClick: () => void;
};

export function ListRow({ title, detail, amount, badge, leading, pressed, onClick }: Props) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left touch-manipulation active:bg-muted",
        pressed && "bg-primary/5",
      )}
    >
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold leading-snug text-foreground break-words">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{detail}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        {amount && <span className="text-base font-black text-foreground">{amount}</span>}
        {badge && (
          <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", badge.className)}>
            {badge.label}
          </span>
        )}
      </span>
    </button>
  );
}

export function ListCard({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-border/40 overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
      {children}
    </div>
  );
}
