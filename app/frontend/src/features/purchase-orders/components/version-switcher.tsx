import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { cleanSelectedPurchaseOrder } from "@/app/purchaseOrderSlice";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { queryKeys } from "@/features/orders/config/constants";
import { purchaseOrderKeys } from "@/features/purchase-orders/config/constants";
import { useFlowVersionStore } from "@/features/purchase-orders/state/use-flow-version";
import { useAppDispatch } from "@/hooks/redux.hooks";

const VERSION_NAMES = { old: "versión antigua", new: "versión nueva" };

export function VersionSwitcher() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const dispatch = useAppDispatch();
  const { version, setVersion } = useFlowVersionStore();
  const next = version === "new" ? "old" : "new";

  // Pedidos y órdenes de compra son distintos en cada versión: lo guardado en
  // caché de la otra versión se descarta y se vuelve a pedir.
  const handleConfirm = () => {
    navigate("/", { replace: true });
    setVersion(next);
    dispatch(cleanSelectedPurchaseOrder());
    for (const queryKey of [
      queryKeys.orders,
      ["orders-available"],
      purchaseOrderKeys.all,
      ["purchase-order"],
    ]) {
      queryClient.resetQueries({ queryKey });
    }
    setOpen(false);
    toast.success(`Ahora usas la ${VERSION_NAMES[next]}`);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="mx-auto mt-6 flex h-11 items-center px-4 text-xs text-muted-foreground/60 touch-manipulation"
        >
          Usando la {VERSION_NAMES[version]}
        </button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl p-5">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle>¿Cambiar a la {VERSION_NAMES[next]}?</DialogTitle>
          <DialogDescription>
            Vas a ver otros pedidos, órdenes de compra y ganancias. Los de la {VERSION_NAMES[version]}{" "}
            no se borran: los encuentras al volver a ella.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Button onClick={() => setOpen(false)} className="h-12 w-full rounded-xl text-base font-bold">
            Seguir en la {VERSION_NAMES[version]}
          </Button>
          <Button
            variant="ghost"
            onClick={handleConfirm}
            className="h-12 w-full rounded-xl text-sm font-bold text-muted-foreground"
          >
            Cambiar a la {VERSION_NAMES[next]}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
