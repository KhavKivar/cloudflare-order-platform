import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Minus, Plus, Save, Search, ShoppingBasket } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { queryKeys } from "@/features/orders/config/constants";
import { getProducts } from "@/features/products/api/get-products";
import type { Product } from "@/features/products/api/product.schema";
import { updatePurchaseOrderProducts } from "@/features/purchase-orders/api/update-purchase-order-products";
import { purchaseOrderKeys } from "@/features/purchase-orders/config/constants";
import { formatQuantityFor200ml } from "@/features/purchase-orders/lib/quantity-format";
import { useOfflineStatus } from "@/hooks/use-offline";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";
import { matchesSearch } from "@/utils/search";

export type AdjustableLine = {
  productId: number;
  productName: string;
  quantity: number;
  buyPriceSupplier: number;
  sizeMl?: number | null;
  batchSize?: number | null;
};

type Props = {
  purchaseOrderId: number;
  lines: AdjustableLine[];
  onClose: () => void;
};

const stepFor = (line: AdjustableLine) =>
  line.batchSize && line.batchSize > 1 ? line.batchSize : 1;

export function AdjustProductsPanel({ purchaseOrderId, lines, onClose }: Props) {
  const queryClient = useQueryClient();
  const { isOffline } = useOfflineStatus();
  const [added, setAdded] = useState<AdjustableLine[]>([]);
  const [quantities, setQuantities] = useState<Record<number, number>>(() =>
    Object.fromEntries(lines.map((line) => [line.productId, line.quantity])),
  );

  const rows = [...lines, ...added];
  const originalQuantity = (productId: number) =>
    lines.find((line) => line.productId === productId)?.quantity ?? 0;
  const changes = rows
    .filter((row) => quantities[row.productId] !== originalQuantity(row.productId))
    .map((row) => ({ productId: row.productId, quantity: quantities[row.productId] }));
  const total = rows.reduce(
    (sum, row) => sum + row.buyPriceSupplier * quantities[row.productId],
    0,
  );

  const setQuantity = (productId: number, quantity: number) =>
    setQuantities((prev) => ({ ...prev, [productId]: Math.max(0, quantity) }));

  const addProduct = (product: Product) => {
    const line: AdjustableLine = {
      productId: product.id,
      productName: product.name,
      quantity: 0,
      buyPriceSupplier: product.buyPriceSupplier,
      sizeMl: product.sizeMl,
      batchSize: product.batchSize,
    };
    setAdded((prev) => [...prev, line]);
    setQuantity(product.id, stepFor(line));
  };

  const mutation = useMutation({
    mutationFn: updatePurchaseOrderProducts,
    onSuccess: (detail) => {
      queryClient.setQueryData(purchaseOrderKeys.detail(purchaseOrderId), detail);
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      toast.success("Productos actualizados");
      onClose();
    },
    onError: () => toast.error("No se pudieron actualizar los productos"),
  });

  const handleSave = () => {
    if (isOffline) {
      toast.error("Esta acción requiere conexión a internet");
      return;
    }
    if (changes.length === 0 || mutation.isPending) return;
    mutation.mutate({ id: purchaseOrderId, items: changes });
  };

  return (
    <div className="rounded-2xl border border-primary/30 bg-card shadow-sm overflow-hidden">
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-border/30">
        <ShoppingBasket className="h-4 w-4 text-amber-400" />
        <h3 className="text-base font-black text-foreground">Ajustar productos</h3>
      </div>

      <p className="px-5 pt-3 text-xs leading-relaxed text-muted-foreground">
        Lo que agregues va al pedido de Distribuidora Viviana. Lo que quites sale
        primero de Viviana y después de los pedidos más nuevos; un pedido que se
        queda sin productos se cancela.
      </p>

      <div className="divide-y divide-border/20 mt-2">
        {rows.map((row) => {
          const quantity = quantities[row.productId];
          const step = stepFor(row);
          return (
            <div key={row.productId} className="flex items-center gap-3 px-5 py-3">
              <div className={cn("flex-1 min-w-0", quantity === 0 && "opacity-40")}>
                <p className="font-bold text-sm text-foreground break-words leading-tight">
                  {row.productName}
                </p>
                <p className="text-xs text-muted-foreground/70 mt-0.5">
                  {formatQuantityFor200ml(quantity, row.batchSize, row.sizeMl, row.productName) ??
                    `${quantity} unidades`}
                  {quantity !== originalQuantity(row.productId) &&
                    ` (antes ${originalQuantity(row.productId)})`}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  aria-label={`Quitar ${row.productName}`}
                  onClick={() => setQuantity(row.productId, quantity - step)}
                  disabled={quantity === 0}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-border/50 bg-muted/30 disabled:opacity-30"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  aria-label={`Cantidad de ${row.productName}`}
                  value={quantity}
                  onChange={(event) =>
                    setQuantity(row.productId, Math.floor(Number(event.target.value) || 0))
                  }
                  className="h-9 w-14 rounded-lg border border-border/50 bg-background text-center text-sm font-bold outline-none focus:border-primary/40"
                />
                <button
                  aria-label={`Agregar ${row.productName}`}
                  onClick={() => setQuantity(row.productId, quantity + step)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-border/50 bg-muted/30"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-5 py-3 border-t border-border/30">
        <AddProductDialog
          excludedIds={new Set(rows.map((row) => row.productId))}
          onSelect={addProduct}
        />
      </div>

      <div className="px-5 py-4 border-t border-border/30 bg-muted/20 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground/70">
            Total estimado
          </span>
          <span className="text-xl font-black text-foreground">{formatChileanPeso(total)}</span>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={mutation.isPending}
            className="flex-1 rounded-xl"
          >
            Cancelar
          </Button>
          <Button
            onClick={handleSave}
            disabled={isOffline || changes.length === 0 || mutation.isPending}
            title={isOffline ? "Sin conexión" : undefined}
            className="flex-1 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold gap-1.5"
          >
            {mutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            {mutation.isPending ? "Guardando..." : "Guardar"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function AddProductDialog({
  excludedIds,
  onSelect,
}: {
  excludedIds: Set<number>;
  onSelect: (product: Product) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { data, isPending } = useQuery({
    queryKey: queryKeys.products,
    queryFn: getProducts,
  });

  const filtered = useMemo(
    () =>
      (data?.products ?? [])
        .filter((product) => !excludedIds.has(product.id))
        .filter((product) => matchesSearch(search, product.name)),
    [data?.products, excludedIds, search],
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch("");
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" className="w-full rounded-xl border border-dashed border-border/60 gap-1.5">
          <Plus className="h-4 w-4" />
          Agregar producto
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl max-w-md">
        <DialogHeader>
          <DialogTitle>Agregar producto</DialogTitle>
          <DialogDescription>Se suma al pedido de Distribuidora Viviana.</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-3 rounded-xl bg-muted/50 border border-border/50 px-4 h-11">
          <Search className="size-4 text-muted-foreground/50 shrink-0" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nombre..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/40"
          />
        </div>
        <div className="max-h-80 overflow-y-auto rounded-xl border border-border/40 divide-y divide-border/30">
          {isPending && (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          )}
          {!isPending && filtered.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">Sin resultados</p>
          )}
          {filtered.map((product) => (
            <button
              key={product.id}
              onClick={() => {
                onSelect(product);
                setOpen(false);
                setSearch("");
              }}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/40"
            >
              <span className="font-bold text-sm text-foreground break-words leading-tight">
                {product.name}
              </span>
              <span className="text-xs font-bold text-muted-foreground shrink-0">
                {formatChileanPeso(product.buyPriceSupplier)}
              </span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
