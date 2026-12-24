import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { Button } from "@/components/ui/button";
import { queryKeys } from "@/features/orders/config/constants";
import { getProducts } from "@/features/products/api/get-products";
import { deletePurchaseOrder } from "@/features/purchase-orders/api/delete-purchase-order";
import type { PurchaseOrderDetail } from "@/features/purchase-orders/api/get-purchase-order";
import {
  previewPurchaseOrderProducts,
  updatePurchaseOrderProducts,
} from "@/features/purchase-orders/api/update-purchase-order-products";
import {
  updatePurchaseOrderStatus,
  type PurchaseOrderStatus,
} from "@/features/purchase-orders/api/update-purchase-order-status";
import { ChangesHistory } from "@/features/purchase-orders/components/changes-history";
import { IncludedOrders } from "@/features/purchase-orders/components/included-orders";
import {
  isRowChanged,
  ProductQuantityRow,
  type ProductRow,
} from "@/features/purchase-orders/components/product-quantity-row";
import { ReviewChangesDialog } from "@/features/purchase-orders/components/review-changes-dialog";
import { purchaseOrderFns, purchaseOrderKeys } from "@/features/purchase-orders/config/constants";
import { PURCHASE_ORDER_STATUS } from "@/features/purchase-orders/config/status";
import { buildOrderChanges, type OrderChange } from "@/features/purchase-orders/lib/order-changes";
import { formatCopyLine } from "@/features/purchase-orders/lib/quantity-format";
import {
  useProductDraftsStore,
  type ProductDraft,
} from "@/features/purchase-orders/state/use-product-drafts";
import { useOfflineStatus } from "@/hooks/use-offline";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

const STATUSES: PurchaseOrderStatus[] = ["pending", "received", "paid"];

const NO_DRAFT: ReadonlyMap<number, ProductDraft> = new Map();

const buildRows = (orders: PurchaseOrderDetail["orders"]): ProductRow[] => {
  const rows = new Map<number, ProductRow>();
  // Las líneas agregadas después tienen id mayor: así quedan siempre al final.
  const lines = orders
    .flatMap((order) => order.lines.map((line) => ({ order, line })))
    .sort((a, b) => a.line.lineId - b.line.lineId);
  for (const { order, line } of lines) {
    const row = rows.get(line.productId) ?? {
      productId: line.productId,
      productName: line.productName ?? "Producto",
      originalQuantity: 0,
      quantity: 0,
      buyPriceSupplier: line.buyPriceSupplier,
      hasMixedPrices: false,
      sizeMl: line.sizeMl,
      batchSize: line.batchSize,
      clients: [],
    };
    row.originalQuantity += line.quantity;
    row.quantity += line.quantity;
    row.hasMixedPrices ||= line.buyPriceSupplier !== row.buyPriceSupplier;
    row.clients.push({
      lineId: line.lineId,
      name: order.localName ?? "Cliente",
      originalQuantity: line.quantity,
      quantity: line.quantity,
    });
    rows.set(line.productId, row);
  }
  return [...rows.values()];
};

export default function PurchaseOrderDetailNewPage() {
  const navigate = useNavigate();
  const purchaseOrderId = Number(useParams().id);
  const queryClient = useQueryClient();
  const { isOffline } = useOfflineStatus();
  const draft = useProductDraftsStore((state) => state.drafts[purchaseOrderId]) ?? NO_DRAFT;
  const { setProduct, resetProduct, clearDraft } = useProductDraftsStore.getState();
  const [prices, setPrices] = useState<Record<number, number>>({});
  const [review, setReview] = useState<OrderChange[] | null>(null);

  const { data: purchaseOrder, error, refetch } = useQuery({
    queryKey: purchaseOrderKeys.detail(purchaseOrderId),
    queryFn: purchaseOrderFns.detail(purchaseOrderId),
  });
  const { data: productsData } = useQuery({ queryKey: queryKeys.products, queryFn: getProducts });
  const products = productsData?.products ?? [];

  const savedRows = buildRows(purchaseOrder?.orders ?? []);
  const savedIds = new Set(savedRows.map((row) => row.productId));
  const addedRows = [...draft.keys()]
    .filter((productId) => !savedIds.has(productId))
    .flatMap((productId) => products.find((product) => product.id === productId) ?? [])
    .map((product): ProductRow => ({
      productId: product.id,
      productName: product.name,
      originalQuantity: 0,
      quantity: 0,
      buyPriceSupplier: product.buyPriceSupplier,
      hasMixedPrices: false,
      sizeMl: product.sizeMl,
      batchSize: product.batchSize,
      clients: [],
    }));
  const rows = [...savedRows, ...addedRows].map((row): ProductRow => {
    const edited = draft.get(row.productId);
    return {
      ...row,
      quantity: edited?.quantity ?? row.quantity,
      buyPriceSupplier: prices[row.productId] || row.buyPriceSupplier,
      clients: row.clients.map((client) => ({
        ...client,
        quantity:
          edited?.quantity === 0
            ? 0
            : (edited?.lines?.find((line) => line.lineId === client.lineId)?.quantity ??
              client.quantity),
      })),
    };
  });
  const items = rows
    .filter(isRowChanged)
    .map((row) => ({
      productId: row.productId,
      quantity: row.quantity,
      lines: row.clients.map(({ lineId, quantity }) => ({ lineId, quantity })),
    }));
  const total = rows.reduce((sum, row) => sum + row.buyPriceSupplier * row.quantity, 0);

  const statusMutation = useMutation({
    mutationFn: (status: PurchaseOrderStatus) => updatePurchaseOrderStatus(purchaseOrderId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      return queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.detail(purchaseOrderId) });
    },
    onError: () => toast.error("No se pudo actualizar el estado"),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deletePurchaseOrder(purchaseOrderId),
    onSuccess: () => {
      toast.success("Orden eliminada");
      clearDraft(purchaseOrderId);
      navigate("/purchase-order", { replace: true });
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    },
    onError: () => toast.error("No se pudo eliminar la orden"),
  });

  const previewMutation = useMutation({
    mutationFn: async () => {
      const [detail, plan] = await Promise.all([
        purchaseOrderFns.detail(purchaseOrderId)(),
        previewPurchaseOrderProducts({ id: purchaseOrderId, items }),
      ]);
      return buildOrderChanges(
        detail.orders,
        plan,
        (id) => products.find((product) => product.id === id)?.name ?? "Producto",
      );
    },
    onSuccess: (changes) => {
      saveMutation.reset();
      setReview(changes);
    },
    onError: () => toast.error("No se pudieron revisar los cambios"),
  });

  const saveMutation = useMutation({
    mutationFn: updatePurchaseOrderProducts,
    onSuccess: (detail) => {
      queryClient.setQueryData(purchaseOrderKeys.detail(purchaseOrderId), detail);
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.changes(purchaseOrderId) });
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      clearDraft(purchaseOrderId);
    },
    onError: () => toast.error("No se pudieron guardar los cambios"),
  });

  const handleCopy = async () => {
    const text = [
      `📦 Orden de Compra #${purchaseOrderId}`,
      "",
      ...rows.map(formatCopyLine),
      "",
      `💰 Total: ${formatChileanPeso(total)}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Lista copiada");
    } catch {
      toast.error("Error al copiar");
    }
  };

  if (!purchaseOrder) {
    return (
      <div className="flex flex-col items-center gap-4 px-4 py-24 text-center text-muted-foreground">
        {error ? (
          <>
            <p className="font-bold">No se pudo cargar la orden</p>
            <Button variant="outline" onClick={() => refetch()} className="h-12 rounded-xl px-6">
              Reintentar
            </Button>
          </>
        ) : (
          <Loader2 className="size-8 animate-spin" />
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-4 pb-40">
      <header className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h1 className="text-2xl font-black tracking-tight">Orden #{purchaseOrderId}</h1>
          <span className="shrink-0 text-sm text-muted-foreground">
            {new Date(purchaseOrder.createdAt).toLocaleDateString("es-CL", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-2xl border border-border/60 bg-card p-1">
          {STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={purchaseOrder.status === status}
              disabled={isOffline || statusMutation.isPending}
              onClick={() => statusMutation.mutate(status)}
              className={cn(
                "h-11 rounded-xl text-sm font-bold text-muted-foreground touch-manipulation disabled:opacity-60",
                purchaseOrder.status === status && PURCHASE_ORDER_STATUS[status].className,
              )}
            >
              {PURCHASE_ORDER_STATUS[status].label}
            </button>
          ))}
        </div>
        <p className="px-1 text-sm text-muted-foreground">
          Al marcar Recibido, los pedidos quedan Entregados; al marcar Pagado, Completados.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
        <h2 className="border-b border-border/40 px-4 py-3 text-lg font-black">
          Productos ({rows.length})
        </h2>
        <div className="divide-y divide-border/40">
          {rows.length === 0 && (
            <p className="py-10 text-center text-sm text-muted-foreground">Sin productos</p>
          )}
          {rows.map((row) => (
            <ProductQuantityRow
              key={row.productId}
              row={row}
              disabled={isOffline}
              onChange={(product) => setProduct(purchaseOrderId, row.productId, product)}
              onReset={() => resetProduct(purchaseOrderId, row.productId)}
              onPriceChange={(price) => setPrices((prev) => ({ ...prev, [row.productId]: price }))}
            />
          ))}
        </div>
        <div className="border-t border-border/40 p-4">
          <Button
            variant="outline"
            disabled={isOffline}
            onClick={() => navigate(`/purchase-order/${purchaseOrderId}/select-product`)}
            className="h-12 w-full gap-2 rounded-xl border-dashed text-base font-bold"
          >
            <Plus className="size-5" />
            Agregar producto
          </Button>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            Lo que agregues va al pedido de Distribuidora Viviana.
          </p>
        </div>
      </section>

      <IncludedOrders
        purchaseOrderId={purchaseOrderId}
        orders={purchaseOrder.orders}
        disabled={isOffline || items.length > 0}
      />
      {items.length > 0 && (
        <p className="px-1 text-sm text-muted-foreground">
          Guarda o descarta los cambios de productos para agregar o sacar pedidos.
        </p>
      )}

      <ChangesHistory purchaseOrderId={purchaseOrderId} />

      <ConfirmDeleteButton
        label="Eliminar orden"
        title={`¿Eliminar la orden #${purchaseOrderId}?`}
        description="Sus pedidos no se borran: quedan sin orden de compra, con el estado que tienen ahora. El historial de cambios sí se borra."
        disabled={isOffline}
        isDeleting={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
      />

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-lg flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-sm text-muted-foreground">
              {items.length === 0
                ? "Total al proveedor"
                : `${items.length} ${items.length === 1 ? "cambio" : "cambios"} sin guardar`}
            </span>
            <span className="text-xl font-black">{formatChileanPeso(total)}</span>
          </div>
          {items.length === 0 ? (
            <Button
              onClick={handleCopy}
              disabled={rows.length === 0}
              className="h-12 w-full gap-2 rounded-xl text-base font-bold"
            >
              <Copy className="size-5" />
              Copiar para el proveedor
            </Button>
          ) : (
            <div className="grid grid-cols-[auto_1fr] gap-2">
              <Button
                variant="outline"
                onClick={() => clearDraft(purchaseOrderId)}
                className="h-12 rounded-xl px-4 text-base font-bold"
              >
                Descartar
              </Button>
              <Button
                disabled={isOffline || previewMutation.isPending}
                onClick={() => previewMutation.mutate()}
                className="h-12 gap-2 rounded-xl text-base font-bold"
              >
                {previewMutation.isPending && <Loader2 className="size-5 animate-spin" />}
                {isOffline ? "Sin conexión" : "Revisar y guardar"}
              </Button>
            </div>
          )}
        </div>
      </div>

      <ReviewChangesDialog
        changes={review}
        isSaved={saveMutation.isSuccess}
        isSaving={saveMutation.isPending}
        onConfirm={() => saveMutation.mutate({ id: purchaseOrderId, items })}
        onClose={() => setReview(null)}
      />
    </div>
  );
}
