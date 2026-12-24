import { Minus, Plus } from "lucide-react";

type Props = {
  label: string;
  quantity: number;
  step: number;
  disabled: boolean;
  autoFocus?: boolean;
  onChange: (quantity: number) => void;
};

const STEP_BUTTON =
  "flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-sm font-black text-foreground touch-manipulation active:bg-muted disabled:opacity-30";

export function QuantityStepper({ label, quantity, step, disabled, autoFocus, onChange }: Props) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        aria-label={`Quitar ${step} de ${label}`}
        disabled={disabled || quantity === 0}
        onClick={() => onChange(Math.max(0, quantity - step))}
        className={STEP_BUTTON}
      >
        {step > 1 ? `−${step}` : <Minus className="size-5" />}
      </button>
      <input
        type="number"
        min="0"
        inputMode="numeric"
        aria-label={`Cantidad de ${label}`}
        placeholder="0"
        disabled={disabled}
        autoFocus={autoFocus}
        value={quantity || ""}
        onFocus={(event) => event.target.select()}
        onChange={(event) => onChange(Math.max(0, Math.floor(Number(event.target.value))))}
        className="h-11 w-16 rounded-xl border border-border bg-background text-center text-lg font-black outline-none focus:border-primary"
      />
      <button
        type="button"
        aria-label={`Agregar ${step} de ${label}`}
        disabled={disabled}
        onClick={() => onChange(quantity + step)}
        className={STEP_BUTTON}
      >
        {step > 1 ? `+${step}` : <Plus className="size-5" />}
      </button>
    </div>
  );
}
