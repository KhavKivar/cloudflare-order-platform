import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,

  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useOfflineStatus } from "@/hooks/use-offline";
import { formatChileanPeso } from "@/utils/format-currency";
import {
  Calendar,
  ChevronDown,
  ClipboardCheck,
  Copy,
  Loader2,
  Pencil,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type OrderLine = {
  name: string;
  quantity: number;
  pricePerUnit: number;
  buyPriceSupplier: number;
};

type OrderCardProps = {
  id: number;
  localName: string;
  status: "pending" | "paid" | "delivered" | "delivered_paid" | "cancelled";
  createdAt: string;
  items: OrderLine[];
  purchaseOrderId?: number | null;
  deleteDialogOpen?: boolean;
  onDeleteDialogOpenChange?: (open: boolean) => void;
  onEdit?: (orderId: number) => void;
  onDelete?: (orderId: number) => void;
  onClick?: () => void;
  isSelected: boolean;
  isUpdating?: boolean;
  isDeleting?: boolean;
};

const STATUS_LABELS: Record<OrderCardProps["status"], string> = {
  pending: "Pendiente",
  paid: "Sin OC",
  delivered: "Entregado",
  delivered_paid: "Completado",
  cancelled: "Cancelado",
};

const STATUS_STYLES: Record<OrderCardProps["status"], string> = {
  pending: "bg-warning/15 text-warning",
  paid: "bg-slate-200 text-slate-600",
  delivered: "bg-emerald/10 text-emerald",
  delivered_paid: "bg-primary/10 text-primary",
  cancelled: "bg-destructive/10 text-destructive",
};

const STATUS_ACCENT: Record<OrderCardProps["status"], string> = {
  pending: "border-l-warning",
  paid: "border-l-slate-400",
  delivered: "border-l-emerald",
  delivered_paid: "border-l-primary",
  cancelled: "border-l-border",
};

const SEGMENTED_OPTIONS: {
  value: "pending" | "cancelled" | "paid" | "delivered_paid";
  label: string;
  activeClass: string;
}[] = [
  {
    value: "pending",
    label: "Pendiente",
    activeClass: "bg-warning/15 text-warning",
  },
  {
    value: "cancelled",
    label: "Cancelado",
    activeClass: "bg-destructive/10 text-destructive",
  },
  {
    value: "paid",
    label: "Sin OC",
    activeClass: "bg-slate-200 text-slate-600",
  },
  {
    value: "delivered_paid",
    label: "Completado",
    activeClass: "bg-emerald/20 text-emerald",
  },
];

const SWITCHABLE_STATUSES = new Set(["pending", "cancelled", "delivered", "delivered_paid", "paid"]);

const OFFLINE_MESSAGE = "Esta acción requiere conexión a internet";
const LINKED_TO_PURCHASE_ORDER_MESSAGE =
  "No se puede eliminar un pedido asociado a una orden de compra";

export default function OrderCard({
  id,
  localName,
  status,
  createdAt,
  items,
  purchaseOrderId,
  isSelected,
  isUpdating = false,
  isDeleting = false,
  deleteDialogOpen,
  onDeleteDialogOpenChange,
  onEdit,
  onClick,
  onDelete,
  onStatusChange,
}: OrderCardProps & {
  onStatusChange?: (
    orderId: number,
    newStatus: OrderCardProps["status"],
  ) => void;
}) {
  const [showStrip, setShowStrip] = useState(false);
  const [internalDeleteOpen, setInternalDeleteOpen] = useState(false);
  const isDeleteOpen = deleteDialogOpen ?? internalDeleteOpen;
  const setDeleteOpen = onDeleteDialogOpenChange ?? setInternalDeleteOpen;
  const { isOffline } = useOfflineStatus();

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOffline) {
      toast.error(OFFLINE_MESSAGE);
      return;
    }
    if (purchaseOrderId) {
      toast.error(LINKED_TO_PURCHASE_ORDER_MESSAGE);
      return;
    }
    onDelete?.(id);
  };

  const total = items.reduce(
    (sum, item) => sum + item.pricePerUnit * item.quantity,
    0,
  );

  const revenue = items.reduce(
    (sum, item) =>
      sum + (item.pricePerUnit - item.buyPriceSupplier) * item.quantity,
    0,
  );

  const canSwitchStatus = !!(onStatusChange && SWITCHABLE_STATUSES.has(status));

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    const orderText = [
      `📦 Local: ${localName}`,
      `🗓️ Fecha: ${new Date(createdAt).toLocaleDateString("es-CL")}`,
      "",
      ...items.map(
        (item) =>
          `• ${item.name}: ${item.quantity} x ${formatChileanPeso(item.pricePerUnit)} = ${formatChileanPeso(item.pricePerUnit * item.quantity)}`,
      ),
      "",
      `💰 Total: ${formatChileanPeso(total)}`,
    ].join("\n");

    try {
      navigator.clipboard.writeText(orderText);
      toast.success("Pedido copiado al portapapeles");
    } catch {
      toast.error("Error al copiar");
    }
  };

  return (
    <article
      onClick={onClick}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border-l-[3px] border text-left transition-all duration-300 cursor-pointer",
        "hover:-translate-y-0.5 hover:scale-[1.006] active:scale-[0.985]",
        STATUS_ACCENT[status],
        isSelected
          ? "border-primary/60 bg-primary/12 shadow-lg shadow-primary/15 ring-2 ring-primary/25"
          : "bg-card shadow-sm border-border/60 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5",
      )}
    >
      {/* MAIN CONTENT */}
      <div className="p-3.5">
        {/* HEADER */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-[9px] font-black uppercase tracking-[0.25em] text-muted-foreground/50">
                Pedido #{id}
              </p>
              {purchaseOrderId && (
                <div className="flex items-center gap-1 bg-primary/10 px-1.5 py-0.5 rounded-full text-primary">
                  <ClipboardCheck className="h-2.5 w-2.5 shrink-0" />
                  <span className="text-[8px] font-black tracking-tight">OC</span>
                </div>
              )}
            </div>
            <h3 className="text-xl font-black text-foreground leading-snug tracking-tight">
              {localName}
            </h3>
          </div>
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            {/* Status badge — tappable if status can be switched */}
            {canSwitchStatus ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowStrip((prev) => !prev);
                }}
                className={cn(
                  "rounded-full px-2.5 h-7 text-[9px] font-black uppercase tracking-widest flex items-center gap-1 transition-opacity touch-manipulation",
                  STATUS_STYLES[status],
                  isUpdating && "opacity-60 pointer-events-none",
                )}
              >
                {isUpdating ? (
                  <Loader2 className="h-2.5 w-2.5 animate-spin shrink-0" />
                ) : (
                  <ChevronDown
                    className={cn(
                      "h-2.5 w-2.5 shrink-0 transition-transform duration-200",
                      showStrip && "rotate-180",
                    )}
                  />
                )}
                {STATUS_LABELS[status]}
              </button>
            ) : (
              <div
                className={cn(
                  "rounded-full px-3 h-7 text-[9px] font-black uppercase tracking-widest flex items-center",
                  STATUS_STYLES[status],
                )}
              >
                {STATUS_LABELS[status]}
              </div>
            )}
            <div className="flex items-center gap-1 bg-emerald/10 px-2 py-1 rounded-full text-emerald border border-emerald/20">
              <TrendingUp className="h-2.5 w-2.5 shrink-0" />
              <span className="text-[10px] font-black tracking-tight">
                +{formatChileanPeso(revenue)}
              </span>
            </div>
          </div>
        </div>

        {/* ITEMS */}
        <div className="mt-3 divide-y divide-border/20">
          {items.map((item, i) => (
            <div key={i} className="flex justify-between items-center py-2">
              <div className="min-w-0 flex-1 pr-3">
                <p className="font-semibold text-foreground/90 text-sm leading-snug">
                  {item.name}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {item.quantity} unidades × {formatChileanPeso(item.pricePerUnit)}
                </p>
              </div>
              <p className="font-bold text-foreground text-sm shrink-0">
                {formatChileanPeso(item.pricePerUnit * item.quantity)}
              </p>
            </div>
          ))}
        </div>

        {/* FOOTER */}
        <div className="mt-2.5 flex items-center justify-between border-t border-border/40 pt-2.5">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-muted-foreground/60">
              <Calendar className="h-3 w-3" />
              <span className="text-[9px] font-black uppercase tracking-widest">
                {new Date(createdAt).toLocaleDateString("es-CL", {
                  day: "2-digit",
                  month: "short",
                })}
              </span>
            </div>
            <div className="flex items-center gap-0">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 rounded-full opacity-40 hover:opacity-100"
                onClick={handleCopy}
              >
                <Copy className="h-3 w-3" />
              </Button>
              {onEdit && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 rounded-full opacity-40 hover:opacity-100"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(id);
                  }}
                >
                  <Pencil className="h-3 w-3" />
                </Button>
              )}
              {onDelete &&
                (purchaseOrderId ? (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 rounded-full opacity-40 hover:opacity-100 text-destructive hover:bg-destructive/10"
                    onClick={(e) => {
                      e.stopPropagation();
                      toast.error(LINKED_TO_PURCHASE_ORDER_MESSAGE);
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                ) : (
                <Dialog open={isDeleteOpen} onOpenChange={setDeleteOpen}>
                  <DialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-full opacity-40 hover:opacity-100 text-destructive hover:bg-destructive/10"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent
                    onClick={(e) => e.stopPropagation()}
                    className="rounded-2xl max-w-sm p-6 gap-0"
                  >
                    <div className="flex flex-col items-center text-center gap-4 pb-6">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10">
                        <Trash2 className="h-6 w-6 text-destructive" />
                      </div>
                      <div>
                        <DialogTitle className="text-lg font-black text-foreground">
                          ¿Eliminar pedido?
                        </DialogTitle>
                        <DialogDescription className="mt-1 text-sm text-muted-foreground">
                          Esta acción no se puede deshacer. Se eliminará el registro del pedido #{id}.
                        </DialogDescription>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button
                        variant="destructive"
                        disabled={isOffline || isDeleting}
                        title={isOffline ? "Sin conexión" : undefined}
                        className="h-11 rounded-xl font-bold"
                        onClick={handleDelete}
                      >
                        {isDeleting ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : null}
                        {isDeleting ? "Eliminando..." : "Eliminar Pedido"}
                      </Button>
                      <DialogClose asChild>
                        <Button variant="ghost" className="h-11 rounded-xl font-bold text-muted-foreground">
                          Cancelar
                        </Button>
                      </DialogClose>
                    </div>
                  </DialogContent>
                </Dialog>
                ))}
            </div>
          </div>
          <div className="text-right">
            <p className="text-[8px] font-black uppercase text-muted-foreground/40 tracking-[0.2em] mb-0.5">
              Total a cobrar
            </p>
            <p className="text-xl font-black text-foreground tracking-tighter">
              {formatChileanPeso(total)}
            </p>
          </div>
        </div>
      </div>

      {/* STATUS STRIP — integrated bottom, revealed by tapping the badge */}
      {canSwitchStatus && showStrip && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "flex border-t border-border/40 overflow-hidden",
            isUpdating && "opacity-50 pointer-events-none",
          )}
        >
          {SEGMENTED_OPTIONS.map((option, i) => {
            const isActive = status === option.value;
            return (
              <button
                key={option.value}
                type="button"
                disabled={isOffline || isUpdating || isActive}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isOffline) {
                    toast.error(OFFLINE_MESSAGE);
                    return;
                  }
                  if (!isUpdating && !isActive) {
                    onStatusChange?.(id, option.value);
                    setShowStrip(false);
                  }
                }}
                className={cn(
                  "flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[10px] font-black uppercase tracking-widest transition-colors duration-150 touch-manipulation",
                  i !== 0 && "border-l border-border/30",
                  isActive
                    ? option.activeClass
                    : "text-muted-foreground/40 hover:text-foreground/60 hover:bg-muted/40 active:bg-muted/60",
                )}
              >
                {isUpdating && isActive ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : null}
                {option.label}
              </button>
            );
          })}
        </div>
      )}
    </article>
  );
}
