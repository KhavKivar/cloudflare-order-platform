import { Plus } from "lucide-react";

import { QuantityStepper } from "@/components/quantity-stepper";
import { cn } from "@/lib/utils";

type Props = {
  name: string;
  detail: string;
  // undefined: todavía no se agrega y solo se ve el botón +.
  quantity: number | undefined;
  step: number;
  isActive: boolean;
  onAdd: () => void;
  onActivate: () => void;
  onChange: (quantity: number) => void;
};

export function CatalogRow({ name, detail, quantity, step, isActive, onAdd, onActivate, onChange }: Props) {
  return (
    <div
      onFocus={onActivate}
      className={cn(
        "flex min-h-18 items-center gap-3 px-4 py-2.5",
        !!quantity && "bg-primary/10",
        isActive && "ring-2 ring-inset ring-primary",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="text-base font-bold leading-snug break-words">{name}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{detail}</p>
      </div>
      {quantity === undefined ? (
        <button
          type="button"
          aria-label={`Agregar ${name}`}
          onClick={onAdd}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground touch-manipulation active:opacity-80"
        >
          <Plus className="size-5" />
        </button>
      ) : (
        <QuantityStepper
          label={name}
          quantity={quantity}
          step={step}
          disabled={false}
          autoFocus={isActive}
          onChange={onChange}
        />
      )}
    </div>
  );
}
