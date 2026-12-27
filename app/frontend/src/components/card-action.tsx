import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

type Props = ComponentProps<"button"> & { icon: LucideIcon; label: string };

// Un botón de la fila de acciones al pie de una tarjeta.
export function CardAction({ icon: Icon, label, className, ...props }: Props) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-12 flex-1 items-center justify-center gap-2 text-sm font-bold text-primary touch-manipulation active:bg-muted disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <Icon className="size-4" />
      {label}
    </button>
  );
}
