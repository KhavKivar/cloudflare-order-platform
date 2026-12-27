import { type FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import type { Product } from "@/features/products/api/product.schema";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

// Las cantidades que más se piden; cualquier otra se escribe.
const QUICK_QUANTITIES = [3, 6, 12, 24, 48, 96];

type Amounts = { quantity: number; pricePerUnit: number };

type Props = {
  product: Product;
  line: Amounts | undefined;
  lastPurchase: Amounts | undefined;
  onSave: (amounts: Amounts) => void;
  onSaveAndContinue?: (amounts: Amounts) => void;
  onRemove: () => void;
};

const onlyDigits = (text: string) => text.replace(/\D/g, "");

export function OrderLineForm({
  product,
  line,
  lastPurchase,
  onSave,
  onSaveAndContinue,
  onRemove,
}: Props) {
  const [quantityText, setQuantityText] = useState(line ? String(line.quantity) : "");
  const [priceText, setPriceText] = useState(
    String(line?.pricePerUnit ?? lastPurchase?.pricePerUnit ?? product.sellPriceClient),
  );

  const quantity = Number(quantityText);
  const pricePerUnit = Number(priceText);
  const isValid = quantity > 0 && pricePerUnit > 0;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isValid) onSave({ quantity, pricePerUnit });
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto flex max-w-2xl flex-col gap-5 px-4 pt-5 pb-8">
      <div>
        <h2 className="break-words text-2xl font-black leading-tight">{product.name}</h2>
        {lastPurchase && (
          <p className="mt-1 text-sm text-muted-foreground tabular-nums">
            La última vez: {lastPurchase.quantity} × {formatChileanPeso(lastPurchase.pricePerUnit)}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="quantity" className="mb-2 block text-sm font-bold text-muted-foreground">
          Cantidad
        </label>
        <div className="grid grid-cols-3 gap-2">
          {QUICK_QUANTITIES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={quantity === option}
              onClick={() => setQuantityText(String(option))}
              className={cn(
                "h-14 rounded-2xl border text-xl font-black tabular-nums transition active:scale-95 touch-manipulation",
                quantity === option
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/60 bg-card",
              )}
            >
              {option}
            </button>
          ))}
        </div>
        <input
          id="quantity"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={quantityText}
          onChange={(event) => setQuantityText(onlyDigits(event.target.value))}
          onFocus={(event) => event.target.select()}
          placeholder="Otra cantidad"
          className="mt-2 h-14 w-full rounded-2xl border border-border/60 bg-card px-4 text-center text-xl font-bold tabular-nums outline-none placeholder:text-base placeholder:font-normal placeholder:text-muted-foreground focus:border-primary"
        />
      </div>

      <div>
        <label htmlFor="price" className="mb-2 block text-sm font-bold text-muted-foreground">
          Precio por unidad
        </label>
        <div className="flex h-14 items-center rounded-2xl border border-border/60 bg-card px-4 focus-within:border-primary">
          <span className="text-xl text-muted-foreground">$</span>
          <input
            id="price"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={priceText}
            onChange={(event) => setPriceText(onlyDigits(event.target.value))}
            onFocus={(event) => event.target.select()}
            className="h-full min-w-0 flex-1 bg-transparent pl-2 text-xl font-bold tabular-nums outline-none"
          />
        </div>
        {pricePerUnit !== product.sellPriceClient && (
          <button
            type="button"
            onClick={() => setPriceText(String(product.sellPriceClient))}
            className="mt-1 h-11 px-1 text-sm font-bold text-primary"
          >
            Usar precio de catálogo: {formatChileanPeso(product.sellPriceClient)}
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Button type="submit" disabled={!isValid} className="h-14 w-full rounded-2xl text-base font-bold">
          {line ? "Guardar" : "Agregar al pedido"}
          {isValid && ` · ${formatChileanPeso(quantity * pricePerUnit)}`}
        </Button>
        {onSaveAndContinue && (
          <Button
            type="button"
            variant="outline"
            disabled={!isValid}
            onClick={() => onSaveAndContinue({ quantity, pricePerUnit })}
            className="h-14 w-full rounded-2xl text-base font-bold"
          >
            {line ? "Guardar" : "Agregar"} y elegir otro
          </Button>
        )}
        {line && (
          <Button
            type="button"
            variant="ghost"
            onClick={onRemove}
            className="h-12 w-full rounded-2xl text-base font-bold text-destructive"
          >
            Quitar del pedido
          </Button>
        )}
      </div>
    </form>
  );
}
