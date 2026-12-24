import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { queryKeys } from "@/features/orders/config/constants";
import { deletePurchaseOrder } from "@/features/purchase-orders/api/delete-purchase-order";
import { purchaseOrderKeys } from "@/features/purchase-orders/config/constants";
import { useProductDraftsStore } from "@/features/purchase-orders/state/use-product-drafts";

type Props = { purchaseOrderId: number; label: string; inCard?: boolean; onDeleted?: () => void };

export function DeletePurchaseOrderButton({ purchaseOrderId, label, inCard, onDeleted }: Props) {
  const queryClient = useQueryClient();
  const { mutate, isPending } = useMutation({
    mutationFn: () => deletePurchaseOrder(purchaseOrderId),
    onSuccess: () => {
      toast.success(`Orden #${purchaseOrderId} eliminada`);
      useProductDraftsStore.getState().clearDraft(purchaseOrderId);
      onDeleted?.();
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      return queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all });
    },
    onError: () => toast.error("No se pudo eliminar la orden"),
  });

  return (
    <ConfirmDeleteButton
      label={label}
      inCard={inCard}
      title={`¿Eliminar la orden #${purchaseOrderId}?`}
      description="Sus pedidos no se borran: quedan sin orden de compra, con el estado que tienen ahora. El historial de cambios sí se borra."
      isDeleting={isPending}
      onConfirm={() => mutate()}
    />
  );
}
