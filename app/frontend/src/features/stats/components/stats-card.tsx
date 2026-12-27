import type { ReactNode } from "react";

type Props = { title: string; hint?: string; children: ReactNode };

export function StatsCard({ title, hint, children }: Props) {
  return (
    <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
      <h2 className="text-lg font-black">{title}</h2>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}
