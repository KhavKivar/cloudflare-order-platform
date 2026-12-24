import { MoreHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ChangesHistory } from "@/features/purchase-orders/components/changes-history";
import { DeletePurchaseOrderButton } from "@/features/purchase-orders/components/delete-purchase-order-button";

type Props = { purchaseOrderId: number; onDeleted: () => void };

export function MoreOptions({ purchaseOrderId, onDeleted }: Props) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          aria-label="Historial y más opciones"
          className="size-11 shrink-0 rounded-full p-0 touch-manipulation"
        >
          <MoreHorizontal className="size-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] rounded-2xl p-4">
        <DialogHeader className="pr-8 text-left">
          <DialogTitle>Historial de cambios</DialogTitle>
          <DialogDescription>Lo que se ajustó en la orden #{purchaseOrderId}.</DialogDescription>
        </DialogHeader>
        <div className="overflow-y-auto">
          <ChangesHistory purchaseOrderId={purchaseOrderId} />
        </div>
        <DeletePurchaseOrderButton
          purchaseOrderId={purchaseOrderId}
          label="Eliminar orden"
          onDeleted={onDeleted}
        />
      </DialogContent>
    </Dialog>
  );
}
