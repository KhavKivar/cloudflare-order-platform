import { useState, type ReactNode } from "react";

import { SearchInput } from "@/components/search-input";
import type { Product } from "@/features/products/api/product.schema";
import { CatalogRow } from "@/features/products/components/catalog-row";
import { matchesSearch } from "@/utils/search";

const QUICK_AMOUNTS = [6, 12, 48];

type CatalogItem = {
  product: Product;
  detail: string;
  // undefined: todavía no se agrega.
  quantity: number | undefined;
  step: number;
};

type Props = {
  items: CatalogItem[];
  intro: ReactNode;
  onChange: (product: Product, quantity: number) => void;
};

// isNew: recién agregado con 1; el primer +48 deja 48 y no 49.
type ActiveProduct = { id: number; isNew: boolean };

export function ProductCatalog({ items, intro, onChange }: Props) {
  const [search, setSearch] = useState("");
  const [active, setActive] = useState<ActiveProduct | null>(null);
  const activeItem = items.find(({ product }) => product.id === active?.id);
  const visible = items.filter(({ product }) => matchesSearch(search, product.name));

  const change = (product: Product, quantity: number) => {
    setActive({ id: product.id, isNew: false });
    onChange(product, quantity);
  };

  const addAmount = (amount: number) => {
    if (!activeItem) return;
    change(activeItem.product, (active?.isNew ? 0 : (activeItem.quantity ?? 0)) + amount);
    // Vuelve a marcar el número, para que escribir lo reemplace.
    const input = document.activeElement;
    if (input instanceof HTMLInputElement && input.type === "number") {
      requestAnimationFrame(() => input.select());
    }
  };

  return (
    <>
      <div className="flex shrink-0 flex-col gap-2 border-b border-border/40 px-4 py-3">
        <SearchInput
          value={search}
          placeholder="Buscar producto"
          onChange={(value) => {
            setSearch(value);
            setActive(null);
          }}
        />
        <div className="grid grid-cols-3 gap-2">
          {QUICK_AMOUNTS.map((amount) => (
            <button
              key={amount}
              type="button"
              aria-label={`Sumar ${amount} a ${activeItem?.product.name ?? "el producto elegido"}`}
              disabled={!activeItem}
              // Sin esto el número pierde el foco y se cierra el teclado.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => addAmount(amount)}
              className="h-11 rounded-xl bg-primary text-base font-black text-primary-foreground touch-manipulation active:opacity-80 disabled:bg-muted disabled:text-muted-foreground"
            >
              +{amount}
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 divide-y divide-border/40 overflow-y-auto overscroll-contain">
        <p className="px-4 py-3 text-sm leading-snug text-muted-foreground [@media(max-height:560px)]:group-has-[input:focus]/form:hidden">{intro}</p>
        {visible.length === 0 && (
          <p className="px-4 py-16 text-center text-muted-foreground">Nada coincide con "{search}"</p>
        )}
        {visible.map(({ product, detail, quantity, step }) => {
          const isActive = product.id === active?.id;
          return (
            <CatalogRow
              key={product.id}
              name={product.name}
              detail={detail}
              // En 0 vuelve a mostrar el +, salvo que se esté escribiendo ahí.
              quantity={quantity || isActive ? quantity : undefined}
              step={step}
              isActive={isActive}
              onAdd={() => {
                setActive({ id: product.id, isNew: step === 1 });
                onChange(product, step);
              }}
              onActivate={() => {
                if (quantity && !isActive) setActive({ id: product.id, isNew: false });
              }}
              onChange={(next) => change(product, next)}
            />
          );
        })}
      </div>
    </>
  );
}
