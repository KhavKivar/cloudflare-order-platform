import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ClipboardList, Copy, Loader2, Pencil } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { useOfflineStatus } from "@/hooks/use-offline";

import { BottomBar } from "@/components/bottom-bar";
import { CardAction } from "@/components/card-action";
import { LineRow } from "@/components/line-row";
import { StatusOptions } from "@/components/status-picker";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getOrdersAvailable } from "@/features/orders/api/get-order-availables";
import {
  type OrderListItem,
  type OrdersResponse,
} from "@/features/orders/api/get-orders";
import { type PurchaseOrderDetail } from "@/features/purchase-orders/api/get-purchase-order";
import { type PurchaseOrdersResponse } from "@/features/purchase-orders/api/get-purchase-orders";
import OrderCard from "@/features/orders/components/OrderCard";
import { queryKeys } from "@/features/orders/config/constants";
import { orderTotal } from "@/features/orders/lib/order-amounts";
import { PurchaseOrderStatusControl } from "@/features/purchase-orders/components/purchase-order-status-control";
import { SupplierSummaryCard } from "@/features/purchase-orders/components/supplier-summary-card";
import { updatePurchaseOrder } from "@/features/purchase-orders/api/update-purchase-order";
import {
  updatePurchaseOrderStatus,
  type PurchaseOrderStatus,
} from "@/features/purchase-orders/api/update-purchase-order-status";
import { purchaseOrderKeys, purchaseOrderFns } from "@/features/purchase-orders/config/constants";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";
import {
  PURCHASE_ORDER_STATUS_LABELS,
  PURCHASE_ORDER_STATUS_STYLES,
  SELECTABLE_PURCHASE_ORDER_STATUSES,
} from "@/features/purchase-orders/lib/purchase-order-status";
import { formatCopyLine, formatCopyLineWithoutPrice } from "@/features/purchase-orders/lib/quantity-format";

// --- TYPES & HELPERS ---

type ConsolidatedLine = {
  productId: number;
  productName: string;
  quantity: number;
  buyPriceSupplier: number;
  sizeMl?: number | null;
  batchSize?: number | null;
};

type OrderLineInput = {
  productId: number;
  productName: string | null;
  buyPriceSupplier: number;
  quantity: number;
  sizeMl?: number | null;
  batchSize?: number | null;
};

type OrderWithLines = { lines: OrderLineInput[] };

type PurchasePriceDifference = {
  productId: number;
  productName: string;
  prices: number[];
};

const buildConsolidatedLines = (orders: OrderWithLines[]): ConsolidatedLine[] => {
  const merged = new Map<number, ConsolidatedLine>();
  orders.forEach((order) => {
    order.lines.forEach((line) => {
      const existing = merged.get(line.productId);
      if (existing) {
        existing.quantity += line.quantity;
        return;
      }
      merged.set(line.productId, {
        productId: line.productId,
        productName: line.productName ?? "Producto",
        quantity: line.quantity,
        buyPriceSupplier: line.buyPriceSupplier,
        sizeMl: line.sizeMl ?? null,
        batchSize: line.batchSize ?? null,
      });
    });
  });
  return Array.from(merged.values());
};

const findPurchasePriceDifferences = (
  orders: OrderWithLines[],
): PurchasePriceDifference[] => {
  const products = new Map<number, { productName: string; prices: Set<number> }>();

  orders.forEach((order) => {
    order.lines.forEach((line) => {
      const existing = products.get(line.productId);
      if (existing) {
        existing.prices.add(line.buyPriceSupplier);
        return;
      }
      products.set(line.productId, {
        productName: line.productName ?? "Producto",
        prices: new Set([line.buyPriceSupplier]),
      });
    });
  });

  return Array.from(products.entries())
    .filter(([, product]) => product.prices.size > 1)
    .map(([productId, product]) => ({
      productId,
      productName: product.productName,
      prices: Array.from(product.prices).sort((a, b) => a - b),
    }));
};

// --- MAIN PAGE ---

export default function PurchaseOrderDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { isOffline } = useOfflineStatus();
  const purchaseOrderId = Number(id);
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [selectedOrderIds, setSelectedOrderIds] = useState<number[]>([]);
  const [showStatusStrip, setShowStatusStrip] = useState(false);
  const [purchasePriceOverrides, setPurchasePriceOverrides] = useState<Record<number, string>>({});

  const updateStatusMutation = useMutation({
    mutationFn: (status: PurchaseOrderStatus) =>
      updatePurchaseOrderStatus(purchaseOrderId, status),
    onMutate: async (status) => {
      await queryClient.cancelQueries({ queryKey: purchaseOrderKeys.detail(purchaseOrderId) });
      await queryClient.cancelQueries({ queryKey: purchaseOrderKeys.all });
      const snapshotDetail = queryClient.getQueryData<PurchaseOrderDetail>(purchaseOrderKeys.detail(purchaseOrderId));
      const snapshotAll = queryClient.getQueryData<PurchaseOrdersResponse>(purchaseOrderKeys.all);
      queryClient.setQueryData<PurchaseOrderDetail>(purchaseOrderKeys.detail(purchaseOrderId), (old) =>
        old ? { ...old, status } : old,
      );
      queryClient.setQueryData<PurchaseOrdersResponse>(purchaseOrderKeys.all, (old) => {
        if (!old) return old;
        return { ...old, orders: old.orders.map((o) => o.purchaseOrderId === purchaseOrderId ? { ...o, status } : o) };
      });
      return { snapshotDetail, snapshotAll };
    },
    onError: (_, __, context) => {
      if (context?.snapshotDetail) queryClient.setQueryData(purchaseOrderKeys.detail(purchaseOrderId), context.snapshotDetail);
      if (context?.snapshotAll) queryClient.setQueryData(purchaseOrderKeys.all, context.snapshotAll);
      toast.error("No se pudo actualizar el estado.");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.detail(purchaseOrderId) });
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all });
      setShowStatusStrip(false);
    },
  });

  const { data: purchaseOrder, isPending, error } = useQuery({
    queryKey: purchaseOrderKeys.detail(purchaseOrderId),
    queryFn: purchaseOrderFns.detail(purchaseOrderId),
    enabled: Number.isFinite(purchaseOrderId),
  });

  const { data: ordersData, isPending: ordersPending, error: ordersError } =
    useQuery<OrdersResponse>({
      queryKey: ["orders-available", purchaseOrderId],
      queryFn: () => getOrdersAvailable(purchaseOrderId),
      enabled: isEditing,
    });

  const updateMutation = useMutation({
    mutationFn: updatePurchaseOrder,
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: purchaseOrderKeys.detail(purchaseOrderId) });
      await queryClient.cancelQueries({ queryKey: purchaseOrderKeys.all });

      const snapshotDetail = queryClient.getQueryData<PurchaseOrderDetail>(purchaseOrderKeys.detail(purchaseOrderId));
      const snapshotAll = queryClient.getQueryData<PurchaseOrdersResponse>(purchaseOrderKeys.all);

      const optimisticOrders = ordersData?.orders
        .filter((o) => payload.orderListIds.includes(o.orderId))
        .map((o) => ({
          orderId: o.orderId,
          createdAt: o.createdAt,
          localName: o.localName,
          phone: o.phone,
          lines: o.lines.map((l) => ({
            lineId: l.lineId,
            productId: l.productId,
            productName: l.productName,
            pricePerUnit: l.pricePerUnit,
            buyPriceSupplier: l.buyPriceSupplier,
            quantity: l.quantity,
            lineTotal: l.lineTotal,
            sizeMl: (l as { sizeMl?: number | null }).sizeMl ?? null,
            batchSize: (l as { batchSize?: number | null }).batchSize ?? null,
          })),
        })) ?? snapshotDetail?.orders ?? [];

      queryClient.setQueryData<PurchaseOrderDetail>(purchaseOrderKeys.detail(purchaseOrderId), (old) =>
        old ? { ...old, orders: optimisticOrders } : old,
      );

      const consolidatedLines = new Map<number, { productId: number; productName: string | null; buyPriceSupplier: number; sellPriceClient: number; quantity: number; sizeMl?: number | null; batchSize?: number | null }>();
      optimisticOrders.forEach((o) => {
        o.lines.forEach((l) => {
          const existing = consolidatedLines.get(l.productId);
          if (existing) {
            existing.quantity += l.quantity;
          } else {
            consolidatedLines.set(l.productId, {
              productId: l.productId,
              productName: l.productName,
              buyPriceSupplier: l.buyPriceSupplier,
              sellPriceClient: 0,
              quantity: l.quantity,
              sizeMl: (l as { sizeMl?: number | null }).sizeMl ?? null,
              batchSize: (l as { batchSize?: number | null }).batchSize ?? null,
            });
          }
        });
      });

      queryClient.setQueryData<PurchaseOrdersResponse>(purchaseOrderKeys.all, (old) => {
        if (!old) return old;
        return {
          ...old,
          orders: old.orders.map((o) =>
            o.purchaseOrderId === purchaseOrderId
              ? { ...o, lines: Array.from(consolidatedLines.values()) }
              : o,
          ),
        };
      });

      return { snapshotDetail, snapshotAll };
    },
    onError: (_, __, context) => {
      if (context?.snapshotDetail) queryClient.setQueryData(purchaseOrderKeys.detail(purchaseOrderId), context.snapshotDetail);
      if (context?.snapshotAll) queryClient.setQueryData(purchaseOrderKeys.all, context.snapshotAll);
      toast.error("Error al actualizar la orden");
    },
    onSuccess: () => {
      toast.success("Orden actualizada correctamente");
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.detail(purchaseOrderId) });
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all });
      setIsEditing(false);
    },
  });

  const consolidated = useMemo(
    () => (purchaseOrder ? buildConsolidatedLines(purchaseOrder.orders) : []),
    [purchaseOrder],
  );

  const purchasePriceDifferences = useMemo(
    () => (purchaseOrder ? findPurchasePriceDifferences(purchaseOrder.orders) : []),
    [purchaseOrder],
  );

  const pricedConsolidated = useMemo(
    () => consolidated.map((line) => {
      const override = Number(purchasePriceOverrides[line.productId]);
      return Number.isFinite(override) && override > 0
        ? { ...line, buyPriceSupplier: override }
        : line;
    }),
    [consolidated, purchasePriceOverrides],
  );

  const effectiveSelectedOrderIds = useMemo(
    () => isEditing ? selectedOrderIds : (purchaseOrder?.orders.map((o) => o.orderId) ?? []),
    [isEditing, selectedOrderIds, purchaseOrder],
  );

  const selectedOrders = useMemo(() => {
    if (!ordersData) return [];
    return ordersData.orders.filter((o) => effectiveSelectedOrderIds.includes(o.orderId));
  }, [ordersData, effectiveSelectedOrderIds]);

  const editConsolidated = useMemo(
    () => buildConsolidatedLines(selectedOrders),
    [selectedOrders],
  );

  const consolidatedTotal = useMemo(
    () => pricedConsolidated.reduce((sum, l) => sum + l.buyPriceSupplier * l.quantity, 0),
    [pricedConsolidated],
  );

  const editConsolidatedTotal = useMemo(
    () => editConsolidated.reduce((sum, l) => sum + l.buyPriceSupplier * l.quantity, 0),
    [editConsolidated],
  );

  const handleStartEdit = () => {
    if (!purchaseOrder) return;
    setSelectedOrderIds(purchaseOrder.orders.map((o) => o.orderId));
    setIsEditing(true);
  };

  const handleToggleOrder = (order: OrderListItem) => {
    setSelectedOrderIds((prev) => {
      const current = isEditing
        ? prev
        : (purchaseOrder?.orders.map((o) => o.orderId) ?? []);
      return current.includes(order.orderId)
        ? current.filter((i) => i !== order.orderId)
        : [...current, order.orderId];
    });
  };

  const handleSaveChanges = () => {
    if (isOffline) {
      toast.error("Esta acción requiere conexión a internet");
      return;
    }
    if (updateMutation.isPending || effectiveSelectedOrderIds.length === 0) return;
    updateMutation.mutate({ id: purchaseOrderId, orderListIds: effectiveSelectedOrderIds });
  };

  // Invalid ID
  if (!Number.isFinite(purchaseOrderId)) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="flex max-w-md flex-col items-center text-center">
          <AlertCircle className="size-10 text-destructive" />
          <h2 className="mt-4 text-lg font-black text-foreground">ID Inválido</h2>
          <p className="mt-2 text-sm text-muted-foreground">No se encontró la orden.</p>
          <Button variant="outline" className="mt-6" onClick={() => navigate("/purchase-order")}>
            Volver al listado
          </Button>
        </div>
      </div>
    );
  }

  const displayLines = isEditing ? editConsolidated : pricedConsolidated;
  const displayTotal = isEditing ? editConsolidatedTotal : consolidatedTotal;

  const copyText = async (text: string, success: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(success);
    } catch {
      toast.error("No se pudo copiar");
    }
  };

  const handleCopyWithoutPrices = () =>
    copyText(displayLines.map(formatCopyLineWithoutPrice).join("\n"), "Productos copiados sin precios");

  const handleCopy = () => {
    if (!purchaseOrder) return;
    const orderText = [
      `📦 Orden de Compra #${purchaseOrder.purchaseOrderId}`,
      `🗓️ Fecha: ${new Date(purchaseOrder.createdAt).toLocaleDateString("es-CL")}`,
      "",
      ...displayLines.map((line) => formatCopyLine(line)),
      "",
      `💰 Total: ${formatChileanPeso(displayTotal)}`,
      "Total a pedir al proveedor",
    ].join("\n");
    return copyText(orderText, "Orden copiada al portapapeles");
  };

  return (
    <div className={cn("mx-auto flex max-w-2xl flex-col gap-4 px-4 pt-4", isEditing ? "pb-24" : "pb-4")}>
      {isPending && (
        <>
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </>
      )}

      {error && (
        <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center">
          <p className="font-bold text-destructive">No se pudo cargar la orden</p>
          <Button
            variant="outline"
            className="mt-4 h-11 rounded-xl font-bold"
            onClick={() => window.location.reload()}
          >
            Reintentar
          </Button>
        </div>
      )}

      {purchaseOrder && (
        <>
          <section className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
            <div className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-xl font-black leading-snug">Orden #{purchaseOrder.purchaseOrderId}</h1>
                  <p className="text-sm text-muted-foreground">
                    {new Date(purchaseOrder.createdAt).toLocaleDateString("es-CL", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <PurchaseOrderStatusControl
                  status={purchaseOrder.status}
                  isOpen={showStatusStrip}
                  isUpdating={updateStatusMutation.isPending}
                  onToggle={() => setShowStatusStrip((v) => !v)}
                />
              </div>
              {showStatusStrip && (
                <div className="mt-3">
                  <StatusOptions
                    statuses={SELECTABLE_PURCHASE_ORDER_STATUSES}
                    labels={PURCHASE_ORDER_STATUS_LABELS}
                    styles={PURCHASE_ORDER_STATUS_STYLES}
                    current={purchaseOrder.status}
                    disabled={isOffline || updateStatusMutation.isPending}
                    onSelect={(status) => updateStatusMutation.mutate(status)}
                  />
                </div>
              )}
            </div>
            <div className="flex divide-x divide-border/60 border-t border-border/60">
              <CardAction icon={Copy} label="Copiar detalles" onClick={handleCopy} />
              <CardAction
                icon={ClipboardList}
                label="Copiar sin precios"
                onClick={handleCopyWithoutPrices}
                disabled={displayLines.length === 0}
              />
            </div>
            {!isEditing && (
              <div className="flex border-t border-border/60">
                <CardAction icon={Pencil} label="Modificar" onClick={handleStartEdit} />
              </div>
            )}
          </section>

          {!isEditing && purchasePriceDifferences.length > 0 && (
            <section className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
              <h2 className="flex items-start gap-2 text-base font-black text-amber-800 dark:text-amber-400">
                <AlertCircle className="mt-0.5 size-5 shrink-0" />
                Hay productos con distintos precios de compra
              </h2>
              <p className="mt-1 text-sm text-foreground/80">
                Define el precio que se usará en este consolidado. Este cambio solo se aplica en esta pantalla.
              </p>
              <div className="mt-4 flex flex-col gap-4">
                {purchasePriceDifferences.map((product) => {
                  const currentPrice = consolidated.find(
                    (line) => line.productId === product.productId,
                  )?.buyPriceSupplier;
                  return (
                    <label key={product.productId} className="block">
                      <span className="block text-sm">
                        <span className="font-bold">{product.productName}:</span>{" "}
                        {product.prices.map(formatChileanPeso).join(" y ")}
                      </span>
                      <span className="mt-1.5 flex h-12 items-center rounded-xl border border-amber-500/30 bg-card px-4 focus-within:border-amber-500">
                        <span className="text-muted-foreground">$</span>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          inputMode="numeric"
                          aria-label={`Precio de compra de ${product.productName}`}
                          value={purchasePriceOverrides[product.productId] ?? String(currentPrice ?? "")}
                          onChange={(event) =>
                            setPurchasePriceOverrides((current) => ({
                              ...current,
                              [product.productId]: event.target.value,
                            }))
                          }
                          className="h-full min-w-0 flex-1 bg-transparent pl-2 text-base font-bold tabular-nums outline-none"
                        />
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          )}

          <SupplierSummaryCard lines={displayLines} total={displayTotal} />

          {!isEditing && (
            <section>
              <h2 className="mb-2 px-1 text-sm font-bold text-muted-foreground">
                Pedidos incluidos ({purchaseOrder.orders.length})
              </h2>
              {purchaseOrder.orders.length === 0 && (
                <p className="rounded-2xl border border-dashed border-border py-10 text-center text-muted-foreground">
                  Sin pedidos asociados
                </p>
              )}
              <div className="flex flex-col gap-3">
                {purchaseOrder.orders.map((order) => (
                  <article
                    key={order.orderId}
                    className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="break-words text-base font-black leading-snug">
                          {order.localName || "Cliente"}
                        </h3>
                        <p className="text-sm text-muted-foreground">Pedido #{order.orderId}</p>
                      </div>
                      <span className="shrink-0 text-base font-black tabular-nums">
                        {formatChileanPeso(orderTotal(order.lines))}
                      </span>
                    </div>
                    <ul className="mt-3 divide-y divide-border/40 border-t border-border/40">
                      {order.lines.map((line) => (
                        <LineRow
                          key={line.lineId}
                          name={line.productName ?? "Producto"}
                          detail={`${line.quantity} un`}
                          amount={
                            <span className="block text-sm font-normal text-muted-foreground">
                              <span className="block">Compra {formatChileanPeso(line.buyPriceSupplier)}</span>
                              <span className="block font-bold text-foreground">
                                Venta {formatChileanPeso(line.pricePerUnit)}
                              </span>
                            </span>
                          }
                        />
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </section>
          )}

          {isEditing && (
            <section>
              <h2 className="px-1 text-lg font-black">Pedidos a incluir</h2>
              <p className="mb-3 px-1 text-sm text-muted-foreground">
                Toca una tarjeta para incluirla o excluirla.
              </p>
              <div className="flex flex-col gap-3">
                {ordersPending &&
                  [0, 1].map((i) => <Skeleton key={i} className="h-48 w-full rounded-2xl" />)}
                {ordersError && (
                  <p className="rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center font-bold text-destructive">
                    No se pudieron cargar los pedidos disponibles
                  </p>
                )}
                {!ordersPending && !ordersError && ordersData?.orders.length === 0 && (
                  <p className="rounded-2xl border border-dashed border-border py-10 text-center text-muted-foreground">
                    No hay pedidos disponibles
                  </p>
                )}
                {ordersData?.orders.map((order) => (
                  <OrderCard
                    key={order.orderId}
                    order={order}
                    isSelected={effectiveSelectedOrderIds.includes(order.orderId)}
                    onToggle={() => handleToggleOrder(order)}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {isEditing && (
        <BottomBar>
          <div className="flex items-center justify-between gap-4">
            <p className="shrink-0 font-bold tabular-nums">
              {effectiveSelectedOrderIds.length}{" "}
              {effectiveSelectedOrderIds.length === 1 ? "pedido" : "pedidos"}
            </p>
            <Button
              onClick={handleSaveChanges}
              disabled={isOffline || selectedOrderIds.length === 0 || updateMutation.isPending}
              className="h-14 flex-1 rounded-2xl text-base font-bold"
            >
              {updateMutation.isPending && <Loader2 className="animate-spin" />}
              {updateMutation.isPending ? "Guardando…" : "Guardar"}
            </Button>
          </div>
        </BottomBar>
      )}
    </div>
  );
}
