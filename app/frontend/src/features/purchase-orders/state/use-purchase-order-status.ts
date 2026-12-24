import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { queryKeys } from "@/features/orders/config/constants";
import {
  updatePurchaseOrderStatus,
  type PurchaseOrderStatus,
} from "@/features/purchase-orders/api/update-purchase-order-status";
import { purchaseOrderKeys } from "@/features/purchase-orders/config/constants";
import { PURCHASE_ORDER_STATUS } from "@/features/purchase-orders/config/status";

export const usePurchaseOrderStatus = (purchaseOrderId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: PurchaseOrderStatus) => updatePurchaseOrderStatus(purchaseOrderId, status),
    onSuccess: (_, status) => {
      toast.success(`Orden #${purchaseOrderId}: ${PURCHASE_ORDER_STATUS[status].label}`);
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all }),
        queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.detail(purchaseOrderId) }),
      ]);
    },
    onError: () => toast.error("No se pudo actualizar el estado"),
  });
};
