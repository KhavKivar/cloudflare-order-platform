import { Minus, Plus, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";

type Props = {
  quantity: number;
  onChange: (quantity: number) => void;
  className?: string;
};

// Sin unidades muestra solo "+"; con una unidad el "−" pasa a ser "quitar".
export function QuantityStepper({ quantity, onChange, className }: Props) {
  if (quantity === 0) {
    return (
      <button
        type="button"
        aria-label="Agregar"
        onClick={() => onChange(1)}
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary transition active:scale-90 touch-manipulation",
          className,
        )}
      >
        <Plus className="h-5 w-5" />
      </button>
    );
  }
  return (
    <div
      className={cn(
        "flex h-11 shrink-0 items-center rounded-full bg-primary text-primary-foreground shadow-sm shadow-primary/30",
        className,
      )}
    >
      <button
        type="button"
        aria-label={quantity === 1 ? "Quitar" : "Una menos"}
        onClick={() => onChange(quantity - 1)}
        className="flex h-11 w-11 items-center justify-center rounded-full active:bg-black/10 touch-manipulation"
      >
        {quantity === 1 ? <Trash2 className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
      </button>
      <span className="min-w-6 text-center text-base font-black tabular-nums">{quantity}</span>
      <button
        type="button"
        aria-label="Una más"
        onClick={() => onChange(quantity + 1)}
        className="flex h-11 w-11 items-center justify-center rounded-full active:bg-black/10 touch-manipulation"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
