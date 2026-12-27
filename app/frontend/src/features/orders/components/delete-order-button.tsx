import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { Loader2, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { deleteOrder } from "@/features/orders/api/delete-order";
import { queryKeys } from "@/features/orders/config/constants";
import { useOfflineStatus } from "@/hooks/use-offline";

export function DeleteOrderButton({ orderId }: { orderId: number }) {
  const queryClient = useQueryClient();
  const { isOffline } = useOfflineStatus();
  const [open, setOpen] = useState(false);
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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          disabled={isOffline}
          className="flex h-12 flex-1 items-center justify-center gap-2 text-sm font-bold text-destructive touch-manipulation active:bg-muted disabled:opacity-50"
        >
          <Trash2 className="size-4" />
          Eliminar
        </button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl p-5">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle>¿Eliminar el pedido #{orderId}?</DialogTitle>
          <DialogDescription>
            Se borra para siempre. Si solo se cayó la venta, puedes marcarlo como Cancelado.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => setOpen(false)} className="h-12 rounded-xl font-bold">
            Volver
          </Button>
          <Button
            variant="destructive"
            disabled={isOffline || isPending}
            onClick={() => mutate()}
            className="h-12 rounded-xl font-bold"
          >
            {isPending ? <Loader2 className="size-5 animate-spin" /> : "Eliminar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
