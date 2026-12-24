import { toast } from "sonner";

import type { OrderListItem } from "@/features/orders/api/get-orders";
import { orderTotal } from "@/features/orders/lib/order-status";
import { formatChileanPeso } from "@/utils/format-currency";

export const copyOrder = async (order: OrderListItem) => {
  const text = [
    `📦 Local: ${order.localName ?? "Cliente"}`,
    `🗓️ Fecha: ${new Date(order.createdAt).toLocaleDateString("es-CL")}`,
    "",
    ...order.lines.map(
      (line) =>
        `• ${line.productName ?? "Producto"}: ${line.quantity} x ${formatChileanPeso(line.pricePerUnit)} = ${formatChileanPeso(line.pricePerUnit * line.quantity)}`,
    ),
    "",
    `💰 Total: ${formatChileanPeso(orderTotal(order))}`,
  ].join("\n");
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Pedido copiado");
  } catch {
    toast.error("Error al copiar");
  }
};
