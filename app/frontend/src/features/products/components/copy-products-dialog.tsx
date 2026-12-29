import { Check, ChevronDown, Copy, Minus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { SearchField } from "@/components/search-field/search-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Product } from "@/features/products/api/product.schema";
import { groupByType, productTypeLabel } from "@/features/products/lib/product-type";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";
import { matchesSearch } from "@/utils/search";

export function CopyProductsDialog({ products }: { products: Product[] }) {
  // Se guardan los desmarcados para que un producto nuevo aparezca marcado por defecto.
  const [unselected, setUnselected] = useState<Set<number>>(new Set());
  const [openTypes, setOpenTypes] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");

  const isSearching = search.trim() !== "";
  const visibleGroups = groupByType(
    products.filter((p) => matchesSearch(search, p.name, productTypeLabel(p.type))),
  );
  const selected = products.filter((p) => !unselected.has(p.id));

  const setSelected = (items: Product[], isSelected: boolean) =>
    setUnselected((prev) => {
      const next = new Set(prev);
      for (const { id } of items) {
        if (isSelected) next.delete(id);
        else next.add(id);
      }
      return next;
    });

  const toggleOpen = (type: string) =>
    setOpenTypes((prev) => {
      const next = new Set(prev);
      if (!next.delete(type)) next.add(type);
      return next;
    });

  const handleCopy = async () => {
    const text = groupByType(selected)
      .map((g) =>
        [
          g.label.toUpperCase(),
          ...g.items.map(
            (p) =>
              `• ${p.name}${p.sizeMl ? ` ${p.sizeMl} ml` : ""}: ${formatChileanPeso(p.sellPriceClient)}`,
          ),
        ].join("\n"),
      )
      .join("\n\n");

    try {
      await navigator.clipboard.writeText(text);
      toast.success(selected.length === 1 ? "1 producto copiado" : `${selected.length} productos copiados`);
    } catch {
      toast.error("Error al copiar");
    }
  };

  return (
    <Dialog onOpenChange={() => setSearch("")}>
      <DialogTrigger asChild>
        <button
          aria-label="Copiar lista de productos"
          className="flex h-12 shrink-0 items-center gap-2 rounded-2xl border border-border/60 bg-card px-4 text-sm font-bold text-primary touch-manipulation active:bg-muted"
        >
          <Copy className="size-4" />
          Copiar
        </button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl p-5">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle>Copiar lista de productos</DialogTitle>
          <DialogDescription>Marca tipos completos o ábrelos para elegir productos.</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            onClick={() => setSelected(products, true)}
            className="h-11 rounded-xl font-bold"
          >
            Todos
          </Button>
          <Button
            variant="outline"
            onClick={() => setSelected(products, false)}
            className="h-11 rounded-xl font-bold"
          >
            Ninguno
          </Button>
        </div>

        <SearchField value={search} onChange={setSearch} placeholder="Buscar producto…" />

        {/* Alto fijo: el diálogo no salta al abrir un tipo ni al buscar. */}
        <div className="flex h-[38dvh] flex-col gap-1.5 overflow-y-auto overscroll-contain">
          {visibleGroups.length === 0 && (
            <p className="mt-6 text-center text-muted-foreground">Nada coincide con "{search}"</p>
          )}
          {visibleGroups.map((g) => {
            const count = g.items.filter((p) => !unselected.has(p.id)).length;
            const isOpen = isSearching || openTypes.has(g.type);
            return (
              <div
                key={g.type}
                className={cn(
                  "shrink-0 overflow-hidden rounded-xl border",
                  count > 0 ? "border-primary/40" : "border-border/60",
                )}
              >
                <div className={cn("flex", count > 0 ? "bg-primary/10" : "bg-card")}>
                  <CheckRow
                    label={g.label}
                    checked={count === 0 ? false : count === g.items.length ? true : "mixed"}
                    onClick={() => setSelected(g.items, count < g.items.length)}
                    detail={count > 0 && count < g.items.length ? `${count} de ${g.items.length}` : `${g.items.length}`}
                    className="font-semibold"
                  />
                  {!isSearching && (
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-label={`Ver productos de ${g.label}`}
                      onClick={() => toggleOpen(g.type)}
                      className="flex w-12 shrink-0 items-center justify-center border-l border-border/60 text-muted-foreground touch-manipulation active:bg-muted"
                    >
                      <ChevronDown className={cn("size-5 transition-transform", isOpen && "rotate-180")} />
                    </button>
                  )}
                </div>
                {isOpen && (
                  <div className="divide-y divide-border/40 border-t border-border/60 bg-card">
                    {g.items.map((p) => (
                      <CheckRow
                        key={p.id}
                        label={p.name}
                        checked={!unselected.has(p.id)}
                        onClick={() => setSelected([p], unselected.has(p.id))}
                        detail={formatChileanPeso(p.sellPriceClient)}
                        className="w-full text-sm"
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <DialogFooter>
          <Button
            className="h-14 w-full gap-2 rounded-2xl text-base font-bold"
            disabled={selected.length === 0}
            onClick={handleCopy}
          >
            <Copy className="h-4 w-4" />
            Copiar {selected.length} {selected.length === 1 ? "producto" : "productos"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type CheckRowProps = {
  label: string;
  detail: string;
  checked: boolean | "mixed";
  onClick: () => void;
  className: string;
};

function CheckRow({ label, detail, checked, onClick, className }: CheckRowProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onClick}
      className={cn(
        "flex min-h-12 min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left touch-manipulation active:bg-muted",
        className,
      )}
    >
      <span
        className={cn(
          "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
          checked ? "border-primary bg-primary text-white" : "border-muted-foreground/50",
        )}
      >
        {checked === "mixed" ? (
          <Minus className="h-3.5 w-3.5" />
        ) : (
          checked && <Check className="h-3.5 w-3.5" />
        )}
      </span>
      <span className="min-w-0 flex-1 break-words leading-snug">{label}</span>
      <span className="shrink-0 text-sm font-normal text-muted-foreground tabular-nums">{detail}</span>
    </button>
  );
}
