import { Minus, Plus, Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatQuantityFor200ml, is200mlProduct } from "@/features/purchase-orders/lib/quantity-format";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

export type ProductRow = {
  productId: number;
  productName: string;
  originalQuantity: number;
  quantity: number;
  buyPriceSupplier: number;
  hasMixedPrices: boolean;
  sizeMl?: number | null;
  batchSize?: number | null;
  clients: { orderId: number; name: string; quantity: number }[];
};

type Props = {
  row: ProductRow;
  disabled: boolean;
  onQuantityChange: (quantity: number) => void;
  onPriceChange: (price: number) => void;
};

const STEP_BUTTON =
  "flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-foreground touch-manipulation active:bg-muted disabled:opacity-30";

export function ProductQuantityRow({ row, disabled, onQuantityChange, onPriceChange }: Props) {
  const { quantity, originalQuantity, productName } = row;
  const boxes = formatQuantityFor200ml(quantity, row.batchSize, row.sizeMl, productName);
  // Solo los de 200 ml se piden por caja; el resto se pide por unidad.
  const step = is200mlProduct(row.sizeMl, productName) ? row.batchSize || 48 : 1;
  const changed = quantity !== originalQuantity;

  return (
    <div className={cn("flex flex-col gap-3 px-4 py-4", changed && "bg-primary/5")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "text-base font-bold leading-snug text-foreground break-words",
              quantity === 0 && "text-muted-foreground line-through",
            )}
          >
            {productName}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {boxes && `${boxes} · `}
            {formatChileanPeso(row.buyPriceSupplier)} c/u
          </p>
          {row.clients.length > 0 && (
            <p className="mt-1 text-sm leading-snug text-muted-foreground break-words">
              {row.clients.map((client) => `${client.name} (${client.quantity})`).join(" · ")}
            </p>
          )}
        </div>
        <span className="shrink-0 text-base font-black text-foreground">
          {formatChileanPeso(row.buyPriceSupplier * quantity)}
        </span>
      </div>

      {row.hasMixedPrices && (
        <label className="flex items-center justify-between gap-3 rounded-xl bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
          Tiene distintos precios de compra. Usar:
          <input
            type="number"
            min="1"
            inputMode="numeric"
            aria-label={`Precio de compra de ${productName}`}
            defaultValue={row.buyPriceSupplier}
            onChange={(event) => onPriceChange(Number(event.target.value))}
            className="h-11 w-24 rounded-lg border border-amber-500/30 bg-background px-2 text-base font-bold text-foreground"
          />
        </label>
      )}

      <div className="flex items-center justify-between gap-2">
        {changed ? (
          <Button
            variant="ghost"
            disabled={disabled}
            onClick={() => onQuantityChange(originalQuantity)}
            className="h-11 gap-1.5 rounded-xl px-3 text-sm font-bold text-primary touch-manipulation"
          >
            <Undo2 className="size-4" />
            Volver a {originalQuantity}
          </Button>
        ) : (
          <Button
            variant="ghost"
            disabled={disabled}
            onClick={() => onQuantityChange(0)}
            className="h-11 rounded-xl px-3 text-sm font-bold text-destructive touch-manipulation"
          >
            No llegó
          </Button>
        )}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={`Quitar ${step} de ${productName}`}
            disabled={disabled || quantity === 0}
            onClick={() => onQuantityChange(quantity - step)}
            className={STEP_BUTTON}
          >
            <Minus className="size-5" />
          </button>
          <input
            type="number"
            min="0"
            inputMode="numeric"
            aria-label={`Cantidad de ${productName}`}
            placeholder="0"
            disabled={disabled}
            value={quantity || ""}
            onFocus={(event) => event.target.select()}
            onChange={(event) => onQuantityChange(Math.floor(Number(event.target.value)))}
            className="h-11 w-16 rounded-xl border border-border bg-background text-center text-lg font-black outline-none focus:border-primary"
          />
          <button
            type="button"
            aria-label={`Agregar ${step} de ${productName}`}
            disabled={disabled}
            onClick={() => onQuantityChange(quantity + step)}
            className={STEP_BUTTON}
          >
            <Plus className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
