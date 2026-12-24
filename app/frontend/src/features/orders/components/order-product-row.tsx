import { Pencil, Plus } from "lucide-react";
import { useState } from "react";

import type { OrderFormItem } from "@/features/orders/state/use-order-form";
import { QuantityStepper } from "@/components/quantity-stepper";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

type Props = {
  name: string;
  listPrice: number;
  item: OrderFormItem | undefined;
  onChange: (item: OrderFormItem) => void;
};

export function OrderProductRow({ name, listPrice, item, onChange }: Props) {
  const [isEditingPrice, setIsEditingPrice] = useState(false);
  const pricePerUnit = item?.pricePerUnit ?? listPrice;

  return (
    <div className={cn("flex items-center gap-3 px-4 py-2", item && item.quantity > 0 && "bg-primary/5")}>
      <div className="min-w-0 flex-1">
        <p className="text-base font-bold leading-snug break-words">{name}</p>
        {item && isEditingPrice ? (
          <input
            type="number"
            min="1"
            inputMode="numeric"
            autoFocus
            aria-label={`Precio de ${name}`}
            value={pricePerUnit || ""}
            onFocus={(event) => event.target.select()}
            onChange={(event) =>
              onChange({ ...item, pricePerUnit: Math.max(0, Math.floor(Number(event.target.value))) })
            }
            onBlur={() => setIsEditingPrice(false)}
            className="mt-1 h-11 w-28 rounded-xl border border-primary bg-background px-3 text-base font-bold outline-none"
          />
        ) : item ? (
          <button
            type="button"
            onClick={() => setIsEditingPrice(true)}
            className={cn(
              "flex h-11 items-center gap-1.5 text-sm font-bold text-primary touch-manipulation",
              pricePerUnit === 0 && "text-destructive",
            )}
          >
            {pricePerUnit === 0 ? "Falta el precio" : `${formatChileanPeso(pricePerUnit)} c/u`}
            <Pencil className="size-3.5" />
          </button>
        ) : (
          <p className="py-1 text-sm text-muted-foreground">{formatChileanPeso(listPrice)}</p>
        )}
      </div>
      {item ? (
        <QuantityStepper
          label={name}
          quantity={item.quantity}
          step={1}
          disabled={false}
          onChange={(quantity) => onChange({ ...item, quantity })}
        />
      ) : (
        <button
          type="button"
          aria-label={`Agregar ${name}`}
          onClick={() => onChange({ quantity: 1, pricePerUnit: listPrice })}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground touch-manipulation active:opacity-80"
        >
          <Plus className="size-5" />
        </button>
      )}
    </div>
  );
}
