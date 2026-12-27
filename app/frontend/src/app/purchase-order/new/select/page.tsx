import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Package } from "lucide-react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router";

import {
  addSelectedPurchaseOrder,
  removeSelectedPurchaseOrder,
  selectedPurchaseOrder,
} from "@/app/purchaseOrderSlice";
import { BottomBar } from "@/components/bottom-bar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getOrders,
  type OrderListItem,
} from "@/features/orders/api/get-orders";
import OrderCard from "@/features/orders/components/OrderCard";
import { useAppSelector } from "@/hooks/redux.hooks";
export default function PurchaseOrderSelectPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const selectedOrders = useAppSelector(selectedPurchaseOrder);

  const {
    data: ordersData,
    isPending,
    error,
  } = useQuery({
    queryKey: ["orders"],
    queryFn: getOrders,
  });

  const ordersDataFiltered = ordersData?.orders.filter(
    (order) =>
      order.purchaseOrderId === null &&
      order.status !== "cancelled" &&
      order.status !== "paid",
  );

  const handleToggleOrder = (order: OrderListItem) => {
    const isSelected = selectedOrders.some(
      (selected) => selected.orderId === order.orderId,
    );
    if (isSelected) {
      dispatch(removeSelectedPurchaseOrder(order));
      return;
    }
    dispatch(addSelectedPurchaseOrder(order));
  };

  const handleGoToSummary = () => {
    if (selectedOrders.length === 0) {
      return;
    }
    navigate("/purchase-order/new/summary");
  };

  return (
    <div className="pt-5">
      <h1 className="px-1 text-xl font-black leading-snug">Seleccionar pedidos</h1>
      <p className="mt-1 px-1 text-sm text-muted-foreground">
        Elige los pedidos que vas a juntar en esta orden de compra.
      </p>

      <div className="mt-4 flex flex-col gap-3">
        {isPending && [0, 1, 2].map((i) => <Skeleton key={i} className="h-48 w-full rounded-2xl" />)}

        {error && (
          <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center">
            <p className="font-bold text-destructive">No se pudieron cargar los pedidos</p>
            <p className="mt-1 text-sm text-destructive/70">Revisa la conexión e intenta de nuevo.</p>
          </div>
        )}

        {!isPending && !error && ordersDataFiltered?.length === 0 && (
          <div className="mt-8 flex flex-col items-center px-6 text-center">
            <Package className="size-10 text-muted-foreground/50" />
            <p className="mt-3 text-lg font-bold">No hay pedidos pendientes</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Todos los pedidos ya están en una orden de compra.
            </p>
          </div>
        )}

        {ordersDataFiltered?.map((order) => (
          <OrderCard
            key={order.orderId}
            order={order}
            isSelected={selectedOrders.some((selected) => selected.orderId === order.orderId)}
            onToggle={() => handleToggleOrder(order)}
          />
        ))}
      </div>

      <BottomBar>
        <div className="flex items-center justify-between gap-4">
          <p className="shrink-0 font-bold tabular-nums">
            {selectedOrders.length} {selectedOrders.length === 1 ? "pedido" : "pedidos"}
          </p>
          <Button
            onClick={handleGoToSummary}
            disabled={selectedOrders.length === 0}
            className="h-14 flex-1 rounded-2xl text-base font-bold"
          >
            Siguiente
            <ArrowRight />
          </Button>
        </div>
      </BottomBar>
    </div>
  );
}
