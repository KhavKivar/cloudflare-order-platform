import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { QuantityStepper } from "@/components/quantity-stepper";
import type { OrderFormItem } from "@/features/orders/state/use-order-form";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

type CatalogProps = {
  name: string;
  listPrice: number;
  item: OrderFormItem | undefined;
  onChange: (item: OrderFormItem) => void;
};

export function CatalogRow({ name, listPrice, item, onChange }: CatalogProps) {
  return (
    <div
      className={cn(
        "flex min-h-18 items-center gap-3 px-4 py-2.5",
        item && item.quantity > 0 && "bg-primary/10",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="text-base font-bold leading-snug break-words">{name}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {formatChileanPeso(item?.pricePerUnit ?? listPrice)}
        </p>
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

type ReviewProps = {
  name: string;
  item: OrderFormItem;
  onChange: (item: OrderFormItem) => void;
  onRemove: () => void;
};

export function ReviewRow({ name, item, onChange, onRemove }: ReviewProps) {
  const [isEditingPrice, setIsEditingPrice] = useState(false);
  return (
    <div className="flex flex-col gap-2 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-base font-bold leading-snug break-words">{name}</p>
        <span className="shrink-0 text-base font-black">
          {formatChileanPeso(item.pricePerUnit * item.quantity)}
        </span>
      </div>
      {isEditingPrice ? (
        <label className="flex items-center gap-3 text-sm text-muted-foreground">
          Precio por unidad
          <input
            type="number"
            min="1"
            inputMode="numeric"
            autoFocus
            value={item.pricePerUnit || ""}
            onFocus={(event) => event.target.select()}
            onChange={(event) =>
              onChange({ ...item, pricePerUnit: Math.max(0, Math.floor(Number(event.target.value))) })
            }
            onBlur={() => setIsEditingPrice(false)}
            className="h-11 w-28 rounded-xl border border-primary bg-background px-3 text-base font-bold text-foreground outline-none"
          />
        </label>
      ) : (
        <button
          type="button"
          onClick={() => setIsEditingPrice(true)}
          className={cn(
            "flex h-11 items-center gap-1.5 self-start text-sm font-bold text-primary touch-manipulation",
            item.pricePerUnit === 0 && "text-destructive",
          )}
        >
          {item.pricePerUnit === 0 ? "Falta el precio" : `${formatChileanPeso(item.pricePerUnit)} c/u`}
          <Pencil className="size-3.5" />
          Cambiar precio
        </button>
      )}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onRemove}
          className="flex h-11 items-center gap-1.5 text-sm font-bold text-destructive touch-manipulation"
        >
          <Trash2 className="size-4" />
          Quitar
        </button>
        <QuantityStepper
          label={name}
          quantity={item.quantity}
          step={1}
          disabled={false}
          onChange={(quantity) => onChange({ ...item, quantity })}
        />
      </div>
    </div>
  );
}
