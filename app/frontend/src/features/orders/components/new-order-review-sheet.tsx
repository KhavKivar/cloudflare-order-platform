import { CheckCircle, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { QuantityStepper } from "@/features/orders/components/quantity-stepper";
import { orderTotal } from "@/features/orders/lib/order-amounts";
import type { NewOrderLine } from "@/features/orders/state/use-new-order";
import { formatChileanPeso } from "@/utils/format-currency";

type ReviewLine = NewOrderLine & { name: string; sellPriceClient: number };

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientName: string;
  lines: ReviewLine[];
  onQuantityChange: (productId: number, quantity: number) => void;
  onPriceChange: (productId: number, pricePerUnit: number) => void;
  onConfirm: () => void;
  onDiscard: () => void;
  isSaving: boolean;
  isOffline: boolean;
};

export function NewOrderReviewSheet({
  open,
  onOpenChange,
  clientName,
  lines,
  onQuantityChange,
  onPriceChange,
  onConfirm,
  onDiscard,
  isSaving,
  isOffline,
}: Props) {
  const total = orderTotal(lines);
  const hasMissingPrice = lines.some((line) => line.pricePerUnit <= 0);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="flex max-h-[92dvh] flex-col gap-0 rounded-t-3xl px-0 pt-3 pb-0"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 shrink-0 rounded-full bg-muted-foreground/20" aria-hidden />
        <SheetHeader className="px-5 pr-12 text-left">
          <SheetTitle className="break-words text-xl font-black leading-snug">{clientName}</SheetTitle>
          <SheetDescription>
            {lines.length} {lines.length === 1 ? "producto" : "productos"} · revisa cantidades y precios
          </SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 divide-y divide-border/40 overflow-y-auto px-5">
          {lines.map((line) => (
            <div key={line.productId} className="py-4">
              <p className="break-words font-semibold leading-snug">{line.name}</p>
              <div className="mt-2 flex items-center gap-3">
                <label className="flex h-11 min-w-0 flex-1 items-center rounded-xl border border-border/60 bg-muted/40 px-3 focus-within:border-primary/50">
                  <span className="text-muted-foreground">$</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    aria-label={`Precio de ${line.name}`}
                    value={line.pricePerUnit || ""}
                    placeholder={String(line.sellPriceClient)}
                    onChange={(event) => onPriceChange(line.productId, Number(event.target.value))}
                    onFocus={(event) => event.target.select()}
                    className="h-full min-w-0 flex-1 bg-transparent pl-1 text-base tabular-nums outline-none"
                  />
                </label>
                <QuantityStepper
                  quantity={line.quantity}
                  onChange={(quantity) => onQuantityChange(line.productId, quantity)}
                />
              </div>
              <p className="mt-1.5 text-right text-sm font-bold tabular-nums text-muted-foreground">
                {formatChileanPeso(line.pricePerUnit * line.quantity)}
              </p>
            </div>
          ))}
        </div>

        <div className="shrink-0 border-t border-border/50 px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="mb-3 flex items-baseline justify-between">
            <span className="font-semibold text-muted-foreground">Total</span>
            <span className="text-3xl font-black tracking-tight tabular-nums">{formatChileanPeso(total)}</span>
          </div>
          {hasMissingPrice && (
            <p className="mb-2 text-sm font-semibold text-destructive">Hay productos sin precio.</p>
          )}
          {isOffline && (
            <p className="mb-2 text-sm font-semibold text-destructive">Sin conexión: no se puede guardar.</p>
          )}
          <Button
            onClick={onConfirm}
            disabled={isSaving || isOffline || hasMissingPrice || lines.length === 0}
            className="h-14 w-full rounded-2xl text-base font-bold"
          >
            {isSaving ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            ) : (
              <CheckCircle className="mr-2 h-5 w-5" />
            )}
            {isSaving ? "Guardando…" : "Confirmar pedido"}
          </Button>
          <button
            type="button"
            onClick={onDiscard}
            disabled={isSaving}
            className="mt-1 h-11 w-full text-sm font-semibold text-muted-foreground active:text-destructive"
          >
            Descartar pedido
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
