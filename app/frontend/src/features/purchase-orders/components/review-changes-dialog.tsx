import { Check, Copy, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  clientNotice,
  isSurplusOrder,
  type OrderChange,
} from "@/features/purchase-orders/lib/order-changes";

type Props = {
  changes: OrderChange[] | null;
  isSaved: boolean;
  isSaving: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

const copyNotice = async (change: OrderChange) => {
  try {
    await navigator.clipboard.writeText(clientNotice(change));
    toast.success(`Aviso para ${change.localName} copiado`);
  } catch {
    toast.error("Error al copiar");
  }
};

export function ReviewChangesDialog({ changes, isSaved, isSaving, onConfirm, onClose }: Props) {
  return (
    <Dialog open={changes !== null} onOpenChange={(open) => !open && !isSaving && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] rounded-2xl p-4">
        <DialogHeader className="pr-8 text-left">
          <DialogTitle>{isSaved ? "Cambios guardados" : "Así quedan los pedidos"}</DialogTitle>
          <DialogDescription>
            {isSaved
              ? "Copia el aviso para cada cliente con cambios."
              : "Revisa a quién le afecta antes de guardar."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 overflow-y-auto">
          {changes?.map((change) => (
            <div key={change.orderId ?? "nuevo"} className="rounded-xl border border-border p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 text-base font-bold leading-snug break-words">
                  {change.localName}
                </p>
                <span className="shrink-0 text-sm text-muted-foreground">
                  {change.orderId ? `#${change.orderId}` : "Pedido nuevo"}
                </span>
              </div>
              {change.cancelled && (
                <p className="mt-1 text-sm font-bold text-destructive">
                  Queda sin productos: se cancela
                </p>
              )}
              <ul className="mt-2 flex flex-col gap-1.5">
                {change.lines.map((line) => (
                  <li key={line.productId} className="flex justify-between gap-3 text-sm">
                    <span className="min-w-0 break-words">{line.productName}</span>
                    <span className="shrink-0 font-bold">
                      {line.before} → {line.after}
                    </span>
                  </li>
                ))}
              </ul>
              {isSaved && !isSurplusOrder(change) && (
                <Button
                  variant="outline"
                  onClick={() => copyNotice(change)}
                  className="mt-3 h-11 w-full gap-2 rounded-xl font-bold"
                >
                  <Copy className="size-4" />
                  Copiar aviso
                </Button>
              )}
            </div>
          ))}
        </div>

        {isSaved ? (
          <Button onClick={onClose} className="h-12 w-full rounded-xl text-base font-bold">
            Listo
          </Button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              disabled={isSaving}
              onClick={onClose}
              className="h-12 rounded-xl text-base font-bold"
            >
              Volver
            </Button>
            <Button
              disabled={isSaving}
              onClick={onConfirm}
              className="h-12 gap-2 rounded-xl text-base font-bold"
            >
              {isSaving ? <Loader2 className="size-5 animate-spin" /> : <Check className="size-5" />}
              Guardar
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
