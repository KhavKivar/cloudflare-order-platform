import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import { FloatingAction } from "@/components/floating-action";
import { ListCard, ListRow } from "@/components/list-row";
import { PageStatus } from "@/components/page-status";
import { SearchInput } from "@/components/search-input";
import { Button } from "@/components/ui/button";
import type { OrderListItem } from "@/features/orders/api/get-orders";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import {
  isAwaitingPurchase,
  ORDER_STATUS,
  orderTotal,
  productCount,
  shortDate,
} from "@/features/orders/lib/order-status";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";
import { matchesSearch } from "@/utils/search";

const PAGE_SIZE = 50;

const FILTERS: { value: string; label: string; matches: (order: OrderListItem) => boolean }[] = [
  { value: "pending", label: "Pendientes", matches: (order) => order.status === "pending" },
  { value: "buy", label: "Por comprar", matches: isAwaitingPurchase },
  { value: "delivered", label: "Por cobrar", matches: (order) => order.status === "delivered" },
  { value: "all", label: "Todos", matches: () => true },
  { value: "cancelled", label: "Cancelados", matches: (order) => order.status === "cancelled" },
];

export default function OrderListNewPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [limit, setLimit] = useState(PAGE_SIZE);
  const { data, error, refetch } = useQuery({ queryKey: queryKeys.orders, queryFn: queryFns.orders });
  const search = params.get("buscar") ?? "";
  const filter = FILTERS.find(({ value }) => value === params.get("ver")) ?? FILTERS[0];

  // En la URL, para que al volver de un pedido la lista siga igual.
  const setParam = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
    setLimit(PAGE_SIZE);
  };

  if (!data) {
    return <PageStatus errorMessage={error && "No se pudieron cargar los pedidos"} onRetry={refetch} />;
  }
  const orders = data.orders.filter(
    (order) =>
      filter.matches(order) &&
      matchesSearch(
        search,
        order.localName,
        String(order.orderId),
        ...order.lines.map((line) => line.productName),
      ),
  );

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-3 px-4 pt-4 pb-20">
      <SearchInput
        value={search}
        placeholder="Cliente, número o producto"
        onChange={(value) => setParam("buscar", value)}
      />
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar">
        {FILTERS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter.value === value}
            onClick={() => setParam("ver", value)}
            className={cn(
              "h-11 shrink-0 rounded-full border px-4 text-sm font-bold touch-manipulation",
              filter.value === value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {orders.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
          {search ? `Nada coincide con "${search}"` : "No hay pedidos aquí"}
        </p>
      ) : (
        <ListCard>
          {orders.slice(0, limit).map((order) => (
            <ListRow
              key={order.orderId}
              title={order.localName ?? "Cliente"}
              detail={`#${order.orderId} · ${shortDate(order.createdAt)} · ${productCount(order.lines.length)}`}
              amount={formatChileanPeso(orderTotal(order))}
              badge={ORDER_STATUS[order.status]}
              onClick={() => navigate(`/order/${order.orderId}`)}
            />
          ))}
        </ListCard>
      )}
      {orders.length > limit && (
        <Button
          variant="outline"
          onClick={() => setLimit(limit + PAGE_SIZE)}
          className="h-12 w-full rounded-xl text-base font-bold"
        >
          Ver más ({orders.length - limit})
        </Button>
      )}
      <FloatingAction label="Nuevo pedido" onClick={() => navigate("/order/new")} />
    </div>
  );
}
