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

type Props = {
  label: string;
  title: string;
  description: string;
  disabled: boolean;
  isDeleting: boolean;
  onConfirm: () => void;
};

export function ConfirmDeleteButton({ label, title, description, disabled, isDeleting, onConfirm }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          disabled={disabled}
          className="h-12 w-full gap-2 rounded-xl text-base font-bold text-destructive"
        >
          <Trash2 className="size-5" />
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
            disabled={disabled || isDeleting}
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
