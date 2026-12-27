import type { ReactNode } from "react";

// Barra fija con el total y la acción principal de una pantalla sin pestañas.
export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border/50 bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl">
      <div className="mx-auto max-w-2xl">{children}</div>
    </div>
  );
}

export function BottomBarTotal({ label, value }: { label: string; value: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between px-1">
      <span className="font-semibold text-muted-foreground">{label}</span>
      <span className="text-3xl font-black tracking-tight tabular-nums">{value}</span>
    </div>
  );
}
