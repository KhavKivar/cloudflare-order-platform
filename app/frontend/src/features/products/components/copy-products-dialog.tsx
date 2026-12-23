import { Check, Copy } from "lucide-react";
import { useMemo, useState } from "react";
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
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

type Props = {
  products: Product[];
  typeLabel: (type: string) => string;
};

export function CopyProductsDialog({ products, typeLabel }: Props) {
  // Se guardan los tipos desmarcados para que un tipo nuevo aparezca marcado por defecto.
  const [unselected, setUnselected] = useState<Set<string>>(new Set());

  const groups = useMemo(() => {
    const byType = new Map<string, Product[]>();
    for (const product of products) {
      byType.set(product.type, [...(byType.get(product.type) ?? []), product]);
    }
    return [...byType.entries()]
      .map(([type, items]) => ({ type, label: typeLabel(type), items }))
      .sort((a, b) => a.label.localeCompare(b.label, "es"));
  }, [products, typeLabel]);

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
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border/50 bg-muted/30 hover:bg-muted/60 transition-colors"
        >
          <Copy className="h-4.5 w-4.5 text-muted-foreground" />
        </button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl max-w-md">
        <DialogHeader className="text-left">
          <DialogTitle className="text-xl font-black text-foreground">
            Copiar lista de productos
          </DialogTitle>
          <DialogDescription>Elegí los tipos de producto que querés copiar.</DialogDescription>
        </DialogHeader>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setUnselected(new Set())}>
            Todos
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setUnselected(new Set(groups.map((g) => g.type)))}
          >
            Ninguno
          </Button>
        </div>

        <div className="flex max-h-80 flex-col gap-1.5 overflow-y-auto">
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
                  "flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
                  checked
                    ? "border-primary/40 bg-primary/10"
                    : "border-border/50 bg-card hover:bg-muted/40",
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
                <span className="flex-1 text-sm font-semibold text-foreground">{g.label}</span>
                <span className="text-xs text-muted-foreground">{g.items.length}</span>
              </button>
            );
          })}
        </div>

        <DialogFooter>
          <Button className="w-full gap-2" disabled={selectedCount === 0} onClick={handleCopy}>
            <Copy className="h-4 w-4" />
            Copiar {selectedCount} {selectedCount === 1 ? "producto" : "productos"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
