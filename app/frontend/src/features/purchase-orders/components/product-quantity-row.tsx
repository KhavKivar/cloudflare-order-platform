import { ChevronDown, Undo2 } from "lucide-react";
import { useState } from "react";

import { QuantityStepper } from "@/components/quantity-stepper";
import { Button } from "@/components/ui/button";
import { SURPLUS_CLIENT_NAME } from "@/features/purchase-orders/lib/order-changes";
import {
  isRowChanged,
  orderedQuantity,
  quantityStep,
  withClientQuantity,
  withSurplusQuantity,
  type ProductRow,
} from "@/features/purchase-orders/lib/product-rows";
import { formatQuantityFor200ml } from "@/features/purchase-orders/lib/quantity-format";
import type { ProductDraft } from "@/features/purchase-orders/state/use-product-drafts";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

type Props = {
  row: ProductRow;
  disabled: boolean;
  onChange: (product: ProductDraft) => void;
  onReset: () => void;
  onPriceChange: (price: number) => void;
};

export function ProductQuantityRow({ row, disabled, onChange, onReset, onPriceChange }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditingExtra, setIsEditingExtra] = useState(false);
  const { productName, quantity } = row;
  const step = quantityStep({ name: productName, sizeMl: row.sizeMl, batchSize: row.batchSize });
  const ordered = orderedQuantity(row);
  const isNew = row.clients.length === 0;
  const changed = isRowChanged(row);
  const hasSurplusClient = row.clients.some((client) => client.isSurplus);
  const showsExtra = isNew || row.extra > 0 || isEditingExtra;

  const changeExtra = (extra: number) => {
    // Sigue a la vista aunque pase por 0 al escribir otro número.
    setIsEditingExtra(true);
    onChange(withSurplusQuantity(row, extra));
  };

  return (
    <div className={cn(changed && "bg-primary/5")}>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left touch-manipulation active:bg-muted"
      >
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block text-base font-black leading-snug text-foreground break-words",
              quantity === 0 && "text-muted-foreground line-through",
            )}
          >
            {productName}
          </span>
          <span className="block text-sm text-muted-foreground">
            {formatQuantityFor200ml(quantity, row.batchSize, row.sizeMl, productName) ?? `${quantity} un`} ×{" "}
            {formatChileanPeso(row.buyPriceSupplier)}
          </span>
          {changed && (
            <span className="block text-sm font-bold text-primary">
              {isNew
                ? `Nuevo, para ${SURPLUS_CLIENT_NAME}`
                : quantity === ordered
                  ? "Cambió el reparto"
                  : `Antes ${ordered}, ahora ${quantity}`}
            </span>
          )}
          {row.buyPrices.length > 1 && (
            <span className="block text-sm font-bold text-amber-700 dark:text-amber-400">
              Tiene distintos precios de compra
            </span>
          )}
        </span>
        <span className="shrink-0 text-base font-black text-foreground">
          {formatChileanPeso(row.buyPriceSupplier * quantity)}
        </span>
        <ChevronDown
          className={cn("size-5 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-180")}
        />
      </button>

      {isOpen && (
        <div className="flex flex-col gap-3 px-4 pb-4">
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

          <div className="flex flex-col gap-3 rounded-xl bg-muted/40 p-3">
            {row.clients.map((client) => (
              <ClientQuantity
                key={client.lineId}
                name={client.name}
                detail={
                  client.quantity === client.originalQuantity
                    ? `Pedido #${client.orderId}`
                    : `Pedido #${client.orderId} · tenía ${client.originalQuantity}`
                }
                label={`${productName} para ${client.name}`}
                quantity={client.quantity}
                step={step}
                disabled={disabled}
                onChange={(next) => onChange(withClientQuantity(row, client.lineId, next))}
              />
            ))}
            {!hasSurplusClient && showsExtra && (
              <ClientQuantity
                name={SURPLUS_CLIENT_NAME}
                detail="Se agrega a su pedido"
                label={`${productName} para ${SURPLUS_CLIENT_NAME}`}
                quantity={row.extra}
                step={step}
                disabled={disabled}
                onChange={changeExtra}
              />
            )}
          </div>

          {(changed || isNew) && (
            <Button
              variant="ghost"
              disabled={disabled}
              onClick={() => {
                setIsEditingExtra(false);
                onReset();
              }}
              className="h-11 gap-1.5 self-start rounded-xl px-3 text-sm font-bold text-primary touch-manipulation"
            >
              <Undo2 className="size-4" />
              {isNew ? "Quitar" : "Deshacer"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

type ClientQuantityProps = {
  name: string;
  detail: string;
  label: string;
  quantity: number;
  step: number;
  disabled: boolean;
  onChange: (quantity: number) => void;
};

function ClientQuantity({ name, detail, ...stepper }: ClientQuantityProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p
          className={cn(
            "text-sm font-bold leading-snug break-words",
            stepper.quantity === 0 && "text-muted-foreground line-through",
          )}
        >
          {name}
        </p>
        <p className="text-sm text-muted-foreground">{detail}</p>
      </div>
      <QuantityStepper {...stepper} />
    </div>
  );
}
