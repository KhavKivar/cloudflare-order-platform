import { Plus } from "lucide-react";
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
import type { Product } from "@/features/products/api/product.schema";
import { formatChileanPeso } from "@/utils/format-currency";
import { matchesSearch } from "@/utils/search";

type Props = {
  products: Product[];
  disabled: boolean;
  onSelect: (product: Product) => void;
};

export function AddProductDialog({ products, disabled, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const filtered = products.filter((product) => matchesSearch(search, product.name));

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    setSearch("");
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className="h-12 w-full gap-2 rounded-xl border-dashed text-base font-bold"
        >
          <Plus className="size-5" />
          Agregar producto
        </Button>
      </DialogTrigger>
      <DialogContent className="top-4 max-h-[calc(100dvh-2rem)] translate-y-0 grid-rows-[auto_auto_minmax(0,1fr)] rounded-2xl p-4">
        <DialogHeader className="pr-8 text-left">
          <DialogTitle>Agregar producto</DialogTitle>
          <DialogDescription>Va al pedido de Distribuidora Viviana.</DialogDescription>
        </DialogHeader>
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar producto..."
          className="h-12 w-full rounded-xl border border-border bg-muted/40 px-4 text-base outline-none focus:border-primary"
        />
        <div className="divide-y divide-border/40 overflow-y-auto">
          {filtered.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">Sin resultados</p>
          )}
          {filtered.map((product) => (
            <button
              key={product.id}
              type="button"
              onClick={() => {
                onSelect(product);
                handleOpenChange(false);
              }}
              className="flex min-h-14 w-full items-center justify-between gap-3 px-1 py-3 text-left active:bg-muted"
            >
              <span className="min-w-0 text-base font-bold leading-snug break-words">
                {product.name}
              </span>
              <span className="shrink-0 text-sm font-bold text-muted-foreground">
                {formatChileanPeso(product.buyPriceSupplier)}
              </span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
