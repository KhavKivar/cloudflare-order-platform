import { useOutletContext } from "react-router";

import type { NewOrderLine } from "@/features/orders/state/use-new-order";

// Crear y editar comparten las pantallas de catálogo y cantidad; cada flujo entrega su pedido por el
// Outlet de su ruta.
export type OrderForm = {
  // null al crear.
  orderId: number | null;
  // null mientras no se elige el cliente.
  localName: string | null;
  lines: NewOrderLine[];
  saveLine: (line: NewOrderLine) => void;
  removeLine: (productId: number) => void;
};

export const useOrderForm = () => useOutletContext<OrderForm>();

export const orderFormPath = (orderId: number | null) =>
  orderId === null ? "/order/new" : `/order/${orderId}/edit`;
