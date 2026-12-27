import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "sonner";

import { ConfirmDeleteAction } from "@/components/confirm-delete-action";
import { queryKeys } from "@/features/orders/config/constants";
import { deletePurchaseOrder } from "@/features/purchase-orders/api/delete-purchase-order";
import { purchaseOrderKeys } from "@/features/purchase-orders/config/constants";

export function DeletePurchaseOrderButton({ purchaseOrderId }: { purchaseOrderId: number }) {
  const queryClient = useQueryClient();
  const { mutate, isPending } = useMutation({
    mutationFn: () => deletePurchaseOrder(purchaseOrderId),
    onSuccess: () => {
      toast.success(`Orden #${purchaseOrderId} eliminada`);
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      return queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all });
    },
    onError: (error) => {
      const message = axios.isAxiosError(error) ? error.response?.data?.message : undefined;
      toast.error(message ?? "No se pudo eliminar la orden de compra");
    },
  });

  return (
    <ConfirmDeleteAction
      title={`¿Eliminar la orden #${purchaseOrderId}?`}
      description="Esta acción no se puede deshacer."
      isDeleting={isPending}
      onConfirm={() => mutate()}
    />
  );
}
