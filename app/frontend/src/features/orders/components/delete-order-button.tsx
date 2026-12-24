import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { deleteOrder } from "@/features/orders/api/delete-order";
import { queryKeys } from "@/features/orders/config/constants";

type Props = { orderId: number; label: string; inCard?: boolean; onDeleted?: () => void };

export function DeleteOrderButton({ orderId, label, inCard, onDeleted }: Props) {
  const queryClient = useQueryClient();
  const { mutate, isPending } = useMutation({
    mutationFn: () => deleteOrder(orderId),
    onSuccess: () => {
      toast.success(`Pedido #${orderId} eliminado`);
      onDeleted?.();
      return queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    },
    onError: () => toast.error("No se pudo eliminar el pedido"),
  });

  return (
    <ConfirmDeleteButton
      label={label}
      inCard={inCard}
      title={`¿Eliminar el pedido #${orderId}?`}
      description="Se borra para siempre. Si solo se cayó la venta, puedes marcarlo como Cancelado."
      isDeleting={isPending}
      onConfirm={() => mutate()}
    />
  );
}
