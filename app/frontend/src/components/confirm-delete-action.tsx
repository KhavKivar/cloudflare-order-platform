import { Loader2, Trash2 } from "lucide-react";
import { useState } from "react";

import { CardAction } from "@/components/card-action";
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

type Props = { title: string; description: string; isDeleting: boolean; onConfirm: () => void };

export function ConfirmDeleteAction({ title, description, isDeleting, onConfirm }: Props) {
  const { isOffline } = useOfflineStatus();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <CardAction icon={Trash2} label="Eliminar" disabled={isOffline} className="text-destructive" />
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
            className="h-12 rounded-xl font-bold text-white"
          >
            {isDeleting ? <Loader2 className="size-5 animate-spin" /> : "Eliminar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
