import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { PageStatus } from "@/components/page-status";
import { SearchInput } from "@/components/search-input";
import { Button } from "@/components/ui/button";
import { createOrder } from "@/features/orders/api/create-order";
import type { OrderDetail } from "@/features/orders/api/get-order";
import type { OrderCreateDto } from "@/features/orders/api/order.schema";
import { updateOrder } from "@/features/orders/api/update-order";
import { ClientStep } from "@/features/orders/components/client-step";
import { OrderProductRow } from "@/features/orders/components/order-product-row";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { productCount } from "@/features/orders/lib/order-status";
import {
  useOrderFormStore,
  type OrderFormDraft,
  type OrderFormItem,
} from "@/features/orders/state/use-order-form";
import { getProducts } from "@/features/products/api/get-products";
import { purchaseOrderKeys } from "@/features/purchase-orders/config/constants";
import { useOfflineStatus } from "@/hooks/use-offline";
import { formatChileanPeso } from "@/utils/format-currency";
import { matchesSearch } from "@/utils/search";

// La API guarda todas las líneas en una consulta y D1 acepta 100 parámetros (5 por línea).
const MAX_PRODUCTS = 20;

const EMPTY_DRAFT: OrderFormDraft = { client: null, items: new Map() };

const draftFromOrder = (order: OrderDetail): OrderFormDraft => ({
  client: { id: order.clientId, name: order.localName ?? "Cliente" },
  items: new Map(
    order.lines.map(({ productId, quantity, pricePerUnit }) => [productId, { quantity, pricePerUnit }]),
  ),
});

export default function OrderFormNewPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const orderId = id ? Number(id) : null;
  const draftKey = id ?? "new";
  const queryClient = useQueryClient();
  const { isOffline } = useOfflineStatus();
  const storedDraft = useOrderFormStore((state) => state.drafts[draftKey]);
  const { setDraft, clearDraft } = useOrderFormStore.getState();
  const [search, setSearch] = useState("");
  const [isChoosingClient, setIsChoosingClient] = useState(false);
  const [onlyChosen, setOnlyChosen] = useState(orderId !== null);

  // Una edición a medias no se guarda: mientras tanto el pedido pudo cambiar desde su orden de compra.
  useEffect(() => {
    if (draftKey === "new") return;
    return () => useOrderFormStore.getState().clearDraft(draftKey);
  }, [draftKey]);

  const productsQuery = useQuery({ queryKey: queryKeys.products, queryFn: getProducts });
  const orderQuery = useQuery({
    queryKey: queryKeys.order(orderId ?? 0),
    queryFn: queryFns.order(orderId ?? 0),
    enabled: orderId !== null,
  });

  const saveMutation = useMutation({
    mutationFn: (payload: OrderCreateDto) =>
      orderId === null ? createOrder(payload) : updateOrder(orderId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all });
      queryClient.invalidateQueries({ queryKey: ["purchase-order"] });
      toast.success(orderId === null ? "Pedido creado" : "Pedido actualizado");
      if (orderId === null) navigate("/order", { replace: true });
      else navigate(-1);
      clearDraft(draftKey);
    },
    onError: () => toast.error("No se pudo guardar el pedido"),
  });

  if (!productsQuery.data || (orderId !== null && !orderQuery.data)) {
    const error = productsQuery.error || orderQuery.error;
    return (
      <PageStatus
        errorMessage={error && "No se pudo cargar"}
        onRetry={() => {
          productsQuery.refetch();
          if (orderId !== null) orderQuery.refetch();
        }}
      />
    );
  }

  const draft = storedDraft ?? (orderQuery.data ? draftFromOrder(orderQuery.data) : EMPTY_DRAFT);
  const chosen = [...draft.items].filter(([, item]) => item.quantity > 0);
  const total = chosen.reduce((sum, [, item]) => sum + item.quantity * item.pricePerUnit, 0);
  const products = productsQuery.data.products.filter(
    (product) =>
      matchesSearch(search, product.name) && (search || !onlyChosen || draft.items.has(product.id)),
  );

  const setItem = (productId: number, item: OrderFormItem) =>
    setDraft(draftKey, { ...draft, items: new Map(draft.items).set(productId, item) });

  const handleSave = () => {
    if (!draft.client) return;
    if (chosen.some(([, item]) => item.pricePerUnit === 0)) {
      toast.error("Hay un producto sin precio");
      setSearch("");
      setOnlyChosen(true);
      return;
    }
    if (chosen.length > MAX_PRODUCTS) {
      toast.error(`Un pedido puede tener hasta ${MAX_PRODUCTS} productos distintos. Divídelo en dos.`);
      return;
    }
    saveMutation.mutate({
      clientId: draft.client.id,
      items: chosen.map(([productId, item]) => ({ productId, ...item })),
    });
  };

  return (
    // Solo se desliza la lista: el buscador y el botón quedan fijos aunque se abra el teclado.
    <div className="mx-auto -mb-18 flex h-[calc(100dvh-65px)] max-w-lg flex-col md:h-[calc(100dvh-73px)]">
      {!draft.client || isChoosingClient ? (
        <ClientStep
          onSelect={(client) => {
            setDraft(draftKey, { ...draft, client });
            setIsChoosingClient(false);
          }}
        />
      ) : (
        <>
          <div className="shrink-0 border-b border-border/40 px-4 py-3">
            <SearchInput value={search} placeholder="Buscar producto" onChange={setSearch} />
          </div>
          <div className="min-h-0 flex-1 divide-y divide-border/40 overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between gap-3 px-4 py-2">
              <p className="min-w-0 text-lg font-black leading-snug break-words">{draft.client.name}</p>
              <div className="flex shrink-0">
                {orderId === null && draft.items.size > 0 && (
                  <Button
                    variant="ghost"
                    onClick={() => clearDraft(draftKey)}
                    className="h-11 rounded-xl px-3 font-bold text-muted-foreground"
                  >
                    Vaciar
                  </Button>
                )}
                <Button
                  variant="ghost"
                  onClick={() => setIsChoosingClient(true)}
                  className="h-11 rounded-xl px-3 font-bold text-primary"
                >
                  Cambiar
                </Button>
              </div>
            </div>
            {products.length === 0 && (
              <p className="px-4 py-16 text-center text-muted-foreground">
                {search ? `Nada coincide con "${search}"` : "Aún no agregas productos"}
              </p>
            )}
            {products.map((product) => (
              <OrderProductRow
                key={product.id}
                name={product.name}
                listPrice={product.sellPriceClient}
                item={draft.items.get(product.id)}
                onChange={(item) => setItem(product.id, item)}
              />
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-3 border-t border-border bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setOnlyChosen(!onlyChosen);
              }}
              className="min-w-0 flex-1 text-left touch-manipulation"
            >
              <span className="block text-xl font-black leading-tight">{formatChileanPeso(total)}</span>
              <span className="block text-sm font-bold text-primary">
                {onlyChosen ? "Ver todo el catálogo" : `Ver ${productCount(chosen.length)}`}
              </span>
            </button>
            <Button
              disabled={isOffline || saveMutation.isPending || chosen.length === 0}
              onClick={handleSave}
              className="h-12 min-w-32 gap-2 rounded-xl px-6 text-base font-bold"
            >
              {saveMutation.isPending && <Loader2 className="size-5 animate-spin" />}
              {isOffline ? "Sin conexión" : "Guardar"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
