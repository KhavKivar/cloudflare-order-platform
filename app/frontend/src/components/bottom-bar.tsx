import type { ReactNode } from "react";

import { formatChileanPeso } from "@/utils/format-currency";

export function BottomBar({ label, total, children }: { label: string; total: number; children: ReactNode }) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-xl font-black leading-tight">{formatChileanPeso(total)}</p>
      </div>
      {children}
    </div>
  );
}
