import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "sonner";

import { ConfirmDeleteAction } from "@/components/confirm-delete-action";
import { deleteOrder } from "@/features/orders/api/delete-order";
import { queryKeys } from "@/features/orders/config/constants";

export function DeleteOrderButton({ orderId }: { orderId: number }) {
  const queryClient = useQueryClient();
  const { mutate, isPending } = useMutation({
    mutationFn: () => deleteOrder(orderId),
    onSuccess: () => {
      toast.success(`Pedido #${orderId} eliminado`);
      return queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    },
    onError: (error) => {
      const message = axios.isAxiosError(error) ? error.response?.data?.message : undefined;
      toast.error(message ?? "No se pudo eliminar el pedido");
    },
  });

  return (
    <ConfirmDeleteAction
      title={`¿Eliminar el pedido #${orderId}?`}
      description="Se borra para siempre. Si solo se cayó la venta, puedes marcarlo como Cancelado."
      isDeleting={isPending}
      onConfirm={() => mutate()}
    />
  );
}
