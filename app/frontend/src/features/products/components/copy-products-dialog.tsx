import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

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
import { groupByType } from "@/features/products/lib/product-type";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

export function CopyProductsDialog({ products }: { products: Product[] }) {
  // Se guardan los tipos desmarcados para que un tipo nuevo aparezca marcado por defecto.
  const [unselected, setUnselected] = useState<Set<string>>(new Set());

  const groups = groupByType(products);
  const selectedGroups = groups.filter((g) => !unselected.has(g.type));
  const selectedCount = selectedGroups.reduce((sum, g) => sum + g.items.length, 0);

  const toggle = (type: string) =>
    setUnselected((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });

  const handleCopy = async () => {
    const text = selectedGroups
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
      toast.success(`${selectedCount} productos copiados al portapapeles`);
    } catch {
      toast.error("Error al copiar");
    }
  };

  return (
    <Dialog>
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
          <DialogDescription>Elige los tipos de producto que quieres copiar.</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            onClick={() => setUnselected(new Set())}
            className="h-11 rounded-xl font-bold"
          >
            Todos
          </Button>
          <Button
            variant="outline"
            onClick={() => setUnselected(new Set(groups.map((g) => g.type)))}
            className="h-11 rounded-xl font-bold"
          >
            Ninguno
          </Button>
        </div>

        <div className="flex max-h-[45dvh] flex-col gap-1.5 overflow-y-auto">
          {groups.map((g) => {
            const checked = !unselected.has(g.type);
            return (
              <button
                key={g.type}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggle(g.type)}
                className={cn(
                  "flex min-h-12 shrink-0 items-center gap-3 rounded-xl border px-3 text-left touch-manipulation",
                  checked
                    ? "border-primary/40 bg-primary/10"
                    : "border-border/60 bg-card active:bg-muted",
                )}
              >
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                    checked ? "border-primary bg-primary text-white" : "border-border",
                  )}
                >
                  {checked && <Check className="h-3.5 w-3.5" />}
                </span>
                <span className="flex-1 font-semibold">{g.label}</span>
                <span className="text-sm text-muted-foreground tabular-nums">{g.items.length}</span>
              </button>
            );
          })}
        </div>

        <DialogFooter>
          <Button className="h-14 w-full gap-2 rounded-2xl text-base font-bold" disabled={selectedCount === 0} onClick={handleCopy}>
            <Copy className="h-4 w-4" />
            Copiar {selectedCount} {selectedCount === 1 ? "producto" : "productos"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
