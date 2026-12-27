import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import axios from "axios";
import { Plus, Search, ShoppingBag, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";

import { Skeleton } from "@/components/ui/skeleton";
import { deleteOrder } from "@/features/orders/api/delete-order";
import { getOrders, type OrderListItem } from "@/features/orders/api/get-orders";
import { type OrderStatus, updateOrderStatus } from "@/features/orders/api/update-order-status";
import { OrderActionsSheet } from "@/features/orders/components/order-actions-sheet";
import { OrderListCard } from "@/features/orders/components/order-list-card";
import { queryKeys } from "@/features/orders/config/constants";
import {
  ORDER_FILTERS,
  matchesOrderFilter,
  orderFilterFrom,
} from "@/features/orders/lib/order-filters";
import { useDebounce } from "@/hooks/use-debounce";
import { useOfflineStatus } from "@/hooks/use-offline";
import { cn } from "@/lib/utils";
import { dayLabel, localDayKey } from "@/utils/local-day";
import { matchesSearch } from "@/utils/search";

type Row =
  | { type: "day"; key: string; label: string; count: number }
  | { type: "order"; key: string; order: OrderListItem };

const toRows = (orders: OrderListItem[]): Row[] => {
  const now = new Date();
  const rows: Row[] = [];
  let currentDay: Extract<Row, { type: "day" }> | undefined;
  for (const order of orders) {
    const date = new Date(order.createdAt);
    const key = localDayKey(date);
    const day: Extract<Row, { type: "day" }> =
      currentDay?.key === key ? currentDay : { type: "day", key, label: dayLabel(date, now), count: 0 };
    if (day !== currentDay) rows.push(day);
    currentDay = day;
    day.count += 1;
    rows.push({ type: "order", key: `order-${order.orderId}`, order });
  }
  return rows;
};

export default function OrdersListPage() {
  const navigate = useNavigate();
  const { isOffline } = useOfflineStatus();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = orderFilterFrom(searchParams.get("estado"));

  const [search, setSearch] = useState("");
  const [searchByProduct, setSearchByProduct] = useState(false);
  const debouncedSearch = useDebounce(search, 300);

  const [sheetOrderId, setSheetOrderId] = useState<number | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState<OrderStatus | null>(null);

  const { data, isPending, isFetching, error } = useQuery({
    queryKey: queryKeys.orders,
    queryFn: getOrders,
  });
  const orders = data?.orders ?? [];

  const visibleOrders = orders.filter((order) => {
    if (!matchesOrderFilter(order, filter)) return false;
    if (!debouncedSearch.trim()) return true;
    return searchByProduct
      ? order.lines.some((line) => matchesSearch(debouncedSearch, line.productName))
      : matchesSearch(debouncedSearch, order.localName, String(order.orderId));
  });
  const rows = toRows(visibleOrders);
  const sheetOrder = orders.find((order) => order.orderId === sheetOrderId);

  const updateStatusMutation = useMutation({
    mutationFn: (payload: { orderId: number; status: OrderStatus }) =>
      updateOrderStatus(payload.orderId, payload.status),
    onMutate: ({ status }) => setUpdatingStatus(status),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      setSheetOpen(false);
      toast.success("Estado actualizado");
    },
    onError: () => toast.error("No se pudo cambiar el estado"),
    onSettled: () => setUpdatingStatus(null),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteOrder,
    onSuccess: () => {
      setSheetOpen(false);
      toast.success("Pedido eliminado");
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    },
    onError: (mutationError) => {
      const message = axios.isAxiosError(mutationError)
        ? mutationError.response?.data?.message
        : undefined;
      toast.error(message ?? "No se pudo eliminar el pedido");
    },
  });

  const requireConnection = () => {
    if (!isOffline) return true;
    toast.error("Esta acción requiere conexión a internet");
    return false;
  };

  const openSheet = (orderId: number) => {
    setSheetOrderId(orderId);
    setSheetOpen(true);
  };

  const listRef = useRef<HTMLDivElement>(null);
  const [scrollMargin, setScrollMargin] = useState(0);
  useLayoutEffect(() => {
    setScrollMargin(listRef.current?.offsetTop ?? 0);
  }, [isPending]);

  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: (index) => (rows[index]?.type === "day" ? 44 : 190),
    getItemKey: (index) => rows[index]!.key,
    overscan: 6,
    scrollMargin,
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-16 z-30 border-b border-border/40 bg-background/95 px-4 pt-3 pb-2 backdrop-blur-xl">
        <div className="mx-auto max-w-2xl">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
            <input
              type="search"
              inputMode="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={searchByProduct ? "Buscar producto…" : "Buscar cliente o número…"}
              className="h-12 w-full rounded-2xl border border-border/60 bg-card pr-11 pl-11 text-base outline-none placeholder:text-muted-foreground/50 focus:border-primary/50"
            />
            {search && (
              <button
                type="button"
                aria-label="Borrar búsqueda"
                onClick={() => setSearch("")}
                className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground active:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1">
            {ORDER_FILTERS.map((option) => {
              const count = orders.filter((order) => option.matches(order)).length;
              const isActive = filter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() =>
                    setSearchParams(
                      (params) => {
                        params.set("estado", option.value);
                        return params;
                      },
                      { replace: true },
                    )
                  }
                  className={cn(
                    "flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors touch-manipulation",
                    isActive
                      ? "border-foreground bg-foreground text-background"
                      : "border-border/60 bg-card text-foreground/70",
                  )}
                >
                  {option.label}
                  {!isPending && (
                    <span className={cn("tabular-nums", isActive ? "opacity-70" : "text-muted-foreground")}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSearchByProduct((value) => !value)}
              className={cn(
                "flex h-9 shrink-0 items-center rounded-full border px-3.5 text-sm font-semibold transition-colors touch-manipulation",
                searchByProduct
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-dashed border-border text-muted-foreground",
              )}
            >
              Buscar por producto
            </button>
          </div>
        </div>
        {isFetching && !isPending && (
          <div className="absolute inset-x-0 bottom-0 h-0.5 animate-pulse bg-primary/60" />
        )}
      </div>

      <div className="mx-auto max-w-2xl px-4 pt-2 pb-28">
        {isPending && (
          <div className="flex flex-col gap-3 pt-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="space-y-3 rounded-2xl border border-border/40 bg-card p-4">
                <div className="flex justify-between gap-3">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-5 w-20" />
                </div>
                <Skeleton className="h-4 w-56" />
                <Skeleton className="h-6 w-24 rounded-full" />
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center">
            <p className="font-bold text-destructive">No se pudieron cargar los pedidos</p>
            <p className="mt-1 text-sm text-destructive/70">Revisa la conexión e intenta de nuevo.</p>
          </div>
        )}

        {!isPending && !error && visibleOrders.length === 0 && (
          <div className="mt-10 flex flex-col items-center px-6 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
              <ShoppingBag className="h-7 w-7 text-muted-foreground/60" />
            </div>
            {debouncedSearch.trim() ? (
              <>
                <p className="text-lg font-bold">Sin resultados</p>
                <p className="mt-1 text-sm text-muted-foreground">Nada coincide con "{search}"</p>
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="mt-4 h-11 px-4 text-sm font-bold text-primary"
                >
                  Borrar búsqueda
                </button>
              </>
            ) : (
              <>
                <p className="text-lg font-bold">No hay pedidos aquí</p>
                <p className="mt-1 text-sm text-muted-foreground">Prueba con otro filtro o crea uno nuevo.</p>
              </>
            )}
          </div>
        )}

        <div ref={listRef} className="relative" style={{ height: virtualizer.getTotalSize() }}>
          {virtualizer.getVirtualItems().map((item) => {
            const row = rows[item.index]!;
            return (
              <div
                key={item.key}
                data-index={item.index}
                ref={virtualizer.measureElement}
                className="absolute top-0 left-0 w-full"
                style={{ transform: `translateY(${item.start - scrollMargin}px)` }}
              >
                {row.type === "day" ? (
                  <div className="flex items-baseline justify-between px-1 pt-4 pb-2">
                    <h2 className="text-sm font-bold text-foreground">{row.label}</h2>
                    <span className="text-xs text-muted-foreground">
                      {row.count} {row.count === 1 ? "pedido" : "pedidos"}
                    </span>
                  </div>
                ) : (
                  <div className="pb-3">
                    <OrderListCard order={row.order} onOpen={() => openSheet(row.order.orderId)} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={() => navigate("/order/new")}
        className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex h-14 items-center gap-2 rounded-full bg-primary pr-6 pl-5 text-base font-bold text-primary-foreground shadow-lg shadow-primary/30 active:scale-95 transition touch-manipulation"
      >
        <Plus className="h-5 w-5" />
        Nuevo pedido
      </button>

      <OrderActionsSheet
        order={sheetOrder}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        updatingStatus={updatingStatus}
        isDeleting={deleteMutation.isPending}
        onStatusChange={(status) => {
          if (sheetOrder && requireConnection()) {
            updateStatusMutation.mutate({ orderId: sheetOrder.orderId, status });
          }
        }}
        onEdit={() => sheetOrder && navigate(`/order/${sheetOrder.orderId}/edit`)}
        onDelete={() => {
          if (sheetOrder && requireConnection()) deleteMutation.mutate(sheetOrder.orderId);
        }}
      />
    </div>
  );
}
