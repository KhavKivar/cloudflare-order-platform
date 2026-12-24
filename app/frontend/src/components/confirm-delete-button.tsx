import { Loader2, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useOfflineStatus } from "@/hooks/use-offline";
import { cn } from "@/lib/utils";

type Props = {
  label: string;
  title: string;
  description: string;
  // Como un botón más de la fila de acciones de una tarjeta.
  inCard?: boolean;
  isDeleting: boolean;
  onConfirm: () => void;
};

export function ConfirmDeleteButton({ label, title, description, inCard, isDeleting, onConfirm }: Props) {
  const { isOffline } = useOfflineStatus();
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          disabled={isOffline}
          className={cn(
            "h-12 gap-2 font-bold text-destructive touch-manipulation",
            inCard ? "flex-1 rounded-none text-sm" : "w-full rounded-xl text-base",
          )}
        >
          <Trash2 className={inCard ? "size-4" : "size-5"} />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl p-5">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => setOpen(false)} className="h-12 rounded-xl font-bold">
            Volver
          </Button>
          <Button
            variant="destructive"
            disabled={isOffline || isDeleting}
            onClick={onConfirm}
            className="h-12 rounded-xl font-bold"
          >
            {isDeleting ? <Loader2 className="size-5 animate-spin" /> : "Eliminar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
