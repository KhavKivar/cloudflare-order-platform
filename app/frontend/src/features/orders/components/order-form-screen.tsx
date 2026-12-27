import { Loader2, Pencil, Plus, Store } from "lucide-react";
import { useNavigate } from "react-router";

import { BottomBar, BottomBarTotal } from "@/components/bottom-bar";
import { Button } from "@/components/ui/button";
import { orderTotal } from "@/features/orders/lib/order-amounts";
import { orderFormPath } from "@/features/orders/state/order-form-context";
import type { NewOrderLine } from "@/features/orders/state/use-new-order";
import type { Product } from "@/features/products/api/product.schema";
import { useOfflineStatus } from "@/hooks/use-offline";
import { formatChileanPeso } from "@/utils/format-currency";

type Props = {
  orderId: number | null;
  localName: string;
  // Solo al crear: un pedido ya hecho no cambia de cliente.
  onChangeClient?: () => void;
  products: Product[];
  lines: NewOrderLine[];
  confirmLabel: string;
  onConfirm: () => void;
  isSaving: boolean;
  discardLabel: string;
  onDiscard: () => void;
};

export function OrderFormScreen({
  orderId,
  localName,
  onChangeClient,
  products,
  lines,
  confirmLabel,
  onConfirm,
  isSaving,
  discardLabel,
  onDiscard,
}: Props) {
  const navigate = useNavigate();
  const { isOffline } = useOfflineStatus();
  const basePath = orderFormPath(orderId);

  return (
    <div className="mx-auto max-w-2xl px-4 pt-3 pb-24">
      <div className="flex min-h-17 items-center gap-3 rounded-2xl border border-border/60 bg-card p-3 pl-4">
        <Store className="h-5 w-5 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">
            {orderId === null ? "Pedido para" : `Pedido #${orderId} para`}
          </p>
          <p className="break-words font-bold leading-snug">{localName}</p>
        </div>
        {onChangeClient && (
          <button
            type="button"
            onClick={onChangeClient}
            className="h-11 shrink-0 rounded-xl px-3 text-sm font-bold text-primary active:bg-primary/10"
          >
            Cambiar
          </button>
        )}
      </div>

      {lines.length > 0 && (
        <div className="mt-4 divide-y divide-border/40 overflow-hidden rounded-2xl border border-border/60 bg-card">
          {lines.map((line) => (
            <button
              key={line.productId}
              type="button"
              onClick={() => navigate(`${basePath}/product/${line.productId}`)}
              className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left active:bg-muted/60 touch-manipulation"
            >
              <span className="min-w-0 flex-1">
                <span className="block break-words font-semibold leading-snug">
                  {products.find((product) => product.id === line.productId)?.name ?? "Producto"}
                </span>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {line.quantity} un × {formatChileanPeso(line.pricePerUnit)}
                </span>
              </span>
              <span className="shrink-0 font-bold tabular-nums">
                {formatChileanPeso(line.quantity * line.pricePerUnit)}
              </span>
              <Pencil className="h-4 w-4 shrink-0 text-muted-foreground/50" />
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => navigate(`${basePath}/product`)}
        className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-primary/40 bg-primary/5 text-base font-bold text-primary transition active:scale-[0.98] touch-manipulation"
      >
        <Plus className="h-5 w-5" />
        {lines.length === 0 ? "Agregar producto" : "Agregar otro producto"}
      </button>

      <button
        type="button"
        onClick={onDiscard}
        disabled={isSaving}
        className="mt-2 h-11 w-full text-sm font-semibold text-muted-foreground active:text-destructive"
      >
        {discardLabel}
      </button>

      <BottomBar>
        <BottomBarTotal label="Total" value={formatChileanPeso(orderTotal(lines))} />
        {isOffline && (
          <p className="mb-2 px-1 text-sm font-semibold text-destructive">Sin conexión: no se puede guardar.</p>
        )}
        <Button
          onClick={onConfirm}
          disabled={isSaving || isOffline || lines.length === 0}
          className="h-14 w-full rounded-2xl text-base font-bold"
        >
          {isSaving && <Loader2 className="animate-spin" />}
          {isSaving ? "Guardando…" : confirmLabel}
        </Button>
      </BottomBar>
    </div>
  );
}
