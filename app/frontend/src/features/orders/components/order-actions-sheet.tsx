import { Copy, Loader2, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { OrderListItem } from "@/features/orders/api/get-orders";
import type { OrderStatus } from "@/features/orders/api/update-order-status";
import { orderTotal } from "@/features/orders/lib/order-amounts";
import {
  ORDER_STATUS_DOTS,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  SELECTABLE_ORDER_STATUSES,
} from "@/features/orders/lib/order-status";
import { useOfflineStatus } from "@/hooks/use-offline";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

type Props = {
  order: OrderListItem | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStatusChange: (status: OrderStatus) => void;
  onEdit: () => void;
  onDelete: () => void;
  updatingStatus: OrderStatus | null;
  isDeleting: boolean;
};

const orderAsText = (order: OrderListItem) =>
  [
    `📦 Local: ${order.localName ?? "Cliente"}`,
    `🗓️ Fecha: ${new Date(order.createdAt).toLocaleDateString("es-CL")}`,
    "",
    ...order.lines.map(
      (line) =>
        `• ${line.productName ?? "Producto"}: ${line.quantity} x ${formatChileanPeso(line.pricePerUnit)} = ${formatChileanPeso(line.pricePerUnit * line.quantity)}`,
    ),
    "",
    `💰 Total: ${formatChileanPeso(orderTotal(order.lines))}`,
  ].join("\n");

export function OrderActionsSheet({
  order,
  open,
  onOpenChange,
  onStatusChange,
  onEdit,
  onDelete,
  updatingStatus,
  isDeleting,
}: Props) {
  const { isOffline } = useOfflineStatus();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleOpenChange = (next: boolean) => {
    if (!next) setConfirmingDelete(false);
    onOpenChange(next);
  };

  const handleCopy = async () => {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(orderAsText(order));
      toast.success("Pedido copiado");
      handleOpenChange(false);
    } catch {
      toast.error("No se pudo copiar");
    }
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[90dvh] gap-0 overflow-y-auto rounded-t-3xl px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-muted-foreground/20" aria-hidden />
        {order && (
          <>
            <SheetHeader className="pr-8 text-left">
              <SheetTitle className="break-words text-xl font-black leading-snug">
                {order.localName ?? "Cliente"}
              </SheetTitle>
              <SheetDescription>
                Pedido #{order.orderId} ·{" "}
                {new Date(order.createdAt).toLocaleDateString("es-CL", {
                  day: "numeric",
                  month: "short",
                })}{" "}
                · {formatChileanPeso(orderTotal(order.lines))}
              </SheetDescription>
            </SheetHeader>

            <p className="mt-6 mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Estado
            </p>
            <div className="grid grid-cols-2 gap-2">
              {SELECTABLE_ORDER_STATUSES.map((status) => {
                const isActive = order.status === status;
                return (
                  <button
                    key={status}
                    type="button"
                    disabled={isOffline || isActive || updatingStatus !== null}
                    onClick={() => onStatusChange(status)}
                    className={cn(
                      "flex h-12 items-center justify-center gap-2 rounded-xl border text-sm font-bold transition-colors touch-manipulation",
                      isActive
                        ? cn("border-transparent", ORDER_STATUS_STYLES[status])
                        : "border-border/60 text-foreground/80 active:bg-muted/60 disabled:opacity-50",
                    )}
                  >
                    {updatingStatus === status ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <span className={cn("h-2 w-2 rounded-full", ORDER_STATUS_DOTS[status])} />
                    )}
                    {ORDER_STATUS_LABELS[status]}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-col gap-2">
              {confirmingDelete ? (
                <div className="rounded-2xl bg-destructive/10 p-4">
                  <p className="font-bold text-destructive">¿Eliminar el pedido #{order.orderId}?</p>
                  <p className="mt-1 text-sm text-foreground/70">Esta acción no se puede deshacer.</p>
                  <div className="mt-4 flex gap-2">
                    <Button
                      variant="ghost"
                      className="h-12 flex-1 rounded-xl font-bold"
                      onClick={() => setConfirmingDelete(false)}
                    >
                      Cancelar
                    </Button>
                    <Button
                      variant="destructive"
                      disabled={isOffline || isDeleting}
                      className="h-12 flex-1 rounded-xl font-bold"
                      onClick={onDelete}
                    >
                      {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Eliminar
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <ActionRow icon={Copy} label="Copiar pedido" onClick={handleCopy} />
                  <ActionRow icon={Pencil} label="Editar pedido" onClick={onEdit} />
                  <ActionRow
                    icon={Trash2}
                    label="Eliminar pedido"
                    hint={
                      order.purchaseOrderId
                        ? `Está en la orden de compra #${order.purchaseOrderId}`
                        : isOffline
                          ? "Requiere conexión a internet"
                          : undefined
                    }
                    disabled={order.purchaseOrderId !== null || isOffline}
                    destructive
                    onClick={() => setConfirmingDelete(true)}
                  />
                </>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function ActionRow({
  icon: Icon,
  label,
  hint,
  disabled,
  destructive,
  onClick,
}: {
  icon: typeof Copy;
  label: string;
  hint?: string;
  disabled?: boolean;
  destructive?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex min-h-14 items-center gap-3 rounded-xl px-3 text-left transition-colors active:bg-muted/60 disabled:opacity-50 touch-manipulation",
        destructive ? "text-destructive" : "text-foreground",
      )}
    >
      <Icon className="h-5 w-5 shrink-0" />
      <span className="flex flex-col">
        <span className="text-base font-semibold">{label}</span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </span>
    </button>
  );
}
