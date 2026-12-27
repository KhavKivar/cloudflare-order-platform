import { useInfiniteQuery } from "@tanstack/react-query";
import { Loader2, Receipt } from "lucide-react";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";

import { FloatingAction } from "@/components/floating-action";
import { Skeleton } from "@/components/ui/skeleton";
import { getPurchaseOrders } from "@/features/purchase-orders/api/get-purchase-orders";
import { PurchaseOrderCard } from "@/features/purchase-orders/components/purchase-order-card";
import { purchaseOrderKeys } from "@/features/purchase-orders/config/constants";

export default function PurchaseOrdersListPage() {
  const navigate = useNavigate();

  const { data, isPending, error, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: purchaseOrderKeys.list(),
    queryFn: ({ pageParam }) => getPurchaseOrders({ pageParam }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
  const orders = data?.pages.flatMap((page) => page.orders) ?? [];

  const loadMoreRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) fetchNextPage();
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-3 px-4 pt-4 pb-28">
      {isPending &&
        [0, 1, 2].map((i) => <Skeleton key={i} className="h-64 w-full rounded-2xl" />)}

      {error && (
        <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center">
          <p className="font-bold text-destructive">No se pudieron cargar las órdenes</p>
          <p className="mt-1 text-sm text-destructive/70">Revisa la conexión e intenta de nuevo.</p>
        </div>
      )}

      {!isPending && !error && orders.length === 0 && (
        <div className="mt-10 flex flex-col items-center px-6 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
            <Receipt className="h-7 w-7 text-muted-foreground/60" />
          </div>
          <p className="text-lg font-bold">Sin órdenes aún</p>
          <p className="mt-1 text-sm text-muted-foreground">Crea la primera con "Nueva orden".</p>
        </div>
      )}

      {orders.map((order) => (
        <PurchaseOrderCard key={order.purchaseOrderId} order={order} />
      ))}

      <div ref={loadMoreRef} />
      {isFetchingNextPage && (
        <Loader2 className="mx-auto my-4 h-6 w-6 animate-spin text-muted-foreground" />
      )}

      <FloatingAction label="Nueva orden" onClick={() => navigate("/purchase-order/new")} />
    </div>
  );
}
