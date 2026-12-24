import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { updateOrderStatus, type OrderStatus } from "@/features/orders/api/update-order-status";
import { queryKeys } from "@/features/orders/config/constants";
import { ORDER_STATUS } from "@/features/orders/lib/order-status";

export const useOrderStatus = (orderId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: OrderStatus) => updateOrderStatus(orderId, status),
    onSuccess: (_, status) => {
      toast.success(`Pedido #${orderId}: ${ORDER_STATUS[status].label}`);
      return queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    },
    onError: () => toast.error("No se pudo cambiar el estado"),
  });
};
