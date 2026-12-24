import { Undo2, Users } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { QuantityStepper } from "@/components/quantity-stepper";
import { formatQuantityFor200ml, is200mlProduct } from "@/features/purchase-orders/lib/quantity-format";
import type { ProductDraft } from "@/features/purchase-orders/state/use-product-drafts";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

export type ProductRow = {
  productId: number;
  productName: string;
  originalQuantity: number;
  quantity: number;
  buyPriceSupplier: number;
  buyPrices: number[];
  sizeMl?: number | null;
  batchSize?: number | null;
  clients: { lineId: number; name: string; originalQuantity: number; quantity: number }[];
};

type Props = {
  row: ProductRow;
  disabled: boolean;
  onChange: (product: ProductDraft) => void;
  onReset: () => void;
  onPriceChange: (price: number) => void;
};

export const isRowChanged = (row: ProductRow) =>
  row.quantity !== row.originalQuantity ||
  row.clients.some((client) => client.quantity !== client.originalQuantity);

export function ProductQuantityRow({ row, disabled, onChange, onReset, onPriceChange }: Props) {
  const [isSplitting, setIsSplitting] = useState(false);
  const { quantity, originalQuantity, productName } = row;
  const boxes = formatQuantityFor200ml(quantity, row.batchSize, row.sizeMl, productName);
  // Solo los de 200 ml se piden por caja; el resto se pide por unidad.
  const step = is200mlProduct(row.sizeMl, productName) ? row.batchSize || 48 : 1;
  const changed = isRowChanged(row);
  const assigned = row.clients.reduce((sum, client) => sum + client.quantity, 0);
  const lines = row.clients.map(({ lineId, quantity }) => ({ lineId, quantity }));

  // Al pasar por 0 (también al borrar el número para escribir otro) se vuelve a
  // partir de lo que pidió cada cliente; si no, todo iría a la distribuidora.
  const handleTotalChange = (next: number) =>
    onChange({ quantity: next, lines: next === 0 || quantity === 0 ? undefined : lines });

  const handleClientChange = (lineId: number, next: number) => {
    const nextLines = lines.map((line) => (line.lineId === lineId ? { lineId, quantity: next } : line));
    const nextAssigned = nextLines.reduce((sum, line) => sum + line.quantity, 0);
    // Si ya se bajó el total, se reparte hasta llegar a él; si no, el total sigue
    // a los clientes y se mantiene lo que iba de más a la distribuidora.
    const total =
      assigned > quantity
        ? Math.min(quantity, nextAssigned)
        : quantity - assigned + nextAssigned;
    onChange({ quantity: total, lines: nextLines });
  };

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
            {boxes ?? `${quantity} un`} × {formatChileanPeso(row.buyPriceSupplier)}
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

      {row.buyPrices.length > 1 && (
        <label className="flex items-center justify-between gap-3 rounded-xl bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
          Precios de compra: {row.buyPrices.map(formatChileanPeso).join(" y ")}. Usar en esta pantalla:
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
            onClick={() => onReset()}
            className="h-11 gap-1.5 rounded-xl px-3 text-sm font-bold text-primary touch-manipulation"
          >
            <Undo2 className="size-4" />
            {originalQuantity === 0 ? "Quitar" : `Volver a ${originalQuantity}`}
          </Button>
        ) : (
          <Button
            variant="ghost"
            disabled={disabled}
            onClick={() => handleTotalChange(0)}
            className="h-11 rounded-xl px-3 text-sm font-bold text-destructive touch-manipulation"
          >
            No llegó
          </Button>
        )}
        <QuantityStepper
          label={productName}
          quantity={quantity}
          step={step}
          disabled={disabled}
          onChange={handleTotalChange}
        />
      </div>

      {row.clients.length > 1 && (
        <Button
          variant="outline"
          aria-expanded={isSplitting}
          onClick={() => setIsSplitting(!isSplitting)}
          className="h-11 w-full gap-2 rounded-xl text-sm font-bold touch-manipulation"
        >
          <Users className="size-4" />
          {isSplitting ? "Ocultar clientes" : "Elegir a qué cliente se le quita"}
        </Button>
      )}
      {isSplitting && (
        <div className="flex flex-col gap-3 rounded-xl bg-muted/40 p-3">
          {row.clients.map((client) => (
            <div key={client.lineId} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p
                  className={cn(
                    "text-sm font-bold leading-snug break-words",
                    client.quantity === 0 && "text-muted-foreground line-through",
                  )}
                >
                  {client.name}
                </p>
                <p className="text-sm text-muted-foreground">
                  Tenía {client.originalQuantity}
                </p>
              </div>
              <QuantityStepper
                label={`${productName} para ${client.name}`}
                quantity={client.quantity}
                step={step}
                disabled={disabled}
                onChange={(next) => handleClientChange(client.lineId, next)}
              />
            </div>
          ))}
          {assigned > quantity && (
            <p className="text-sm font-bold text-amber-700 dark:text-amber-400">
              Falta quitar {assigned - quantity}. Si no eliges a quién, se descuenta primero de
              Distribuidora Viviana y después del pedido más nuevo.
            </p>
          )}
          {assigned < quantity && (
            <p className="text-sm text-muted-foreground">
              {quantity - assigned} van a Distribuidora Viviana.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
