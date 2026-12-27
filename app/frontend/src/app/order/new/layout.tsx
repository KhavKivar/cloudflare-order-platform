import { Outlet } from "react-router";

import type { OrderForm } from "@/features/orders/state/order-form-context";
import { useNewOrderStore } from "@/features/orders/state/use-new-order";

export default function NewOrderLayout() {
  const { client, lines, saveLine, removeLine } = useNewOrderStore();
  return (
    <Outlet
      context={
        { orderId: null, localName: client?.localName ?? null, lines, saveLine, removeLine } satisfies OrderForm
      }
    />
  );
}
