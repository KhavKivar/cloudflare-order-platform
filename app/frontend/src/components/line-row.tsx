import type { ReactNode } from "react";

type Props = { name: string; detail: string; amount: ReactNode };

// Un producto dentro de un pedido u orden de compra; va dentro de un <ul>.
export function LineRow({ name, detail, amount }: Props) {
  return (
    <li className="flex items-start justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="break-words text-base font-semibold leading-snug">{name}</p>
        <p className="text-sm text-muted-foreground tabular-nums">{detail}</p>
      </div>
      <div className="shrink-0 text-right text-base font-bold tabular-nums">{amount}</div>
    </li>
  );
}
