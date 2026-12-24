import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";

import { PageStatus } from "@/components/page-status";
import { SearchInput } from "@/components/search-input";
import { Button } from "@/components/ui/button";
import { createOrder } from "@/features/orders/api/create-order";
import type { OrderDetail } from "@/features/orders/api/get-order";
import type { OrderCreateDto } from "@/features/orders/api/order.schema";
import { updateOrder } from "@/features/orders/api/update-order";
import { ClientStep } from "@/features/orders/components/client-step";
import { CatalogRow, ReviewRow } from "@/features/orders/components/order-product-row";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { formStep, STEP_PARAM, type FormStep } from "@/features/orders/lib/form-steps";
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
  const [params, setParams] = useSearchParams();
  const isEditing = id !== undefined;
  const orderId = id ? Number(id) : null;
  const draftKey = id ?? "new";
  const queryClient = useQueryClient();
  const { isOffline } = useOfflineStatus();
  const storedDraft = useOrderFormStore((state) => state.drafts[draftKey]);
  const { setDraft, clearDraft } = useOrderFormStore.getState();
  const [search, setSearch] = useState("");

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
  const catalog = productsQuery.data.products;
  const products = catalog.filter((product) => matchesSearch(search, product.name));
  const productName = (productId: number) =>
    catalog.find((product) => product.id === productId)?.name ??
    orderQuery.data?.lines.find((line) => line.productId === productId)?.productName ??
    "Producto";

  const setItem = (productId: number, item: OrderFormItem) =>
    setDraft(draftKey, { ...draft, items: new Map(draft.items).set(productId, item) });

  const handleSave = () => {
    if (!draft.client) return;
    if (chosen.some(([, item]) => item.pricePerUnit === 0)) {
      toast.error("Hay un producto sin precio");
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

  // Sin cliente no hay nada que revisar (por ejemplo, al volver atrás después de guardar).
  const step = draft.client ? formStep(params.toString(), isEditing) : "cliente";
  const isChangingClient = params.get(STEP_PARAM) === "cliente";
  const goTo = (next: FormStep) => {
    setSearch("");
    setParams({ [STEP_PARAM]: next });
  };
  const itemCount = productCount(chosen.length);

  return (
    // Solo se desliza la lista: el buscador y el botón quedan fijos aunque se abra el teclado.
    <div className="mx-auto -mb-18 flex h-[calc(100dvh-65px)] max-w-lg flex-col md:h-[calc(100dvh-73px)]">
      {step === "cliente" && (
        <ClientStep
          header={
            !isEditing &&
            !isChangingClient &&
            draft.client && (
              <div className="flex flex-col gap-3 bg-primary/10 p-4">
                <p className="text-base leading-snug">
                  Tienes un pedido sin guardar de <b>{draft.client.name}</b> ({itemCount}).
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    onClick={() => clearDraft(draftKey)}
                    className="h-11 rounded-xl font-bold"
                  >
                    Borrarlo
                  </Button>
                  <Button onClick={() => goTo("productos")} className="h-11 rounded-xl font-bold">
                    Seguir
                  </Button>
                </div>
              </div>
            )
          }
          onSelect={(client) => {
            setDraft(draftKey, { ...draft, client });
            if (isChangingClient) navigate(-1);
            else goTo("productos");
          }}
        />
      )}

      {step === "productos" && (
        <>
          <div className="shrink-0 border-b border-border/40 px-4 py-3">
            <SearchInput value={search} placeholder="Buscar producto" onChange={setSearch} />
          </div>
          <div className="min-h-0 flex-1 divide-y divide-border/40 overflow-y-auto overscroll-contain">
            <p className="px-4 py-3 text-sm leading-snug text-muted-foreground">
              Toca <b className="text-foreground">+</b> en cada producto que pidió{" "}
              <b className="text-foreground">{draft.client?.name}</b>.
            </p>
            {products.length === 0 && (
              <p className="px-4 py-16 text-center text-muted-foreground">Nada coincide con "{search}"</p>
            )}
            {products.map((product) => (
              <CatalogRow
                key={product.id}
                name={product.name}
                listPrice={product.sellPriceClient}
                item={draft.items.get(product.id)}
                onChange={(item) => setItem(product.id, item)}
              />
            ))}
          </div>
          <BottomBar label={itemCount} total={total}>
            <Button
              disabled={chosen.length === 0}
              onClick={() => (isEditing ? navigate(-1) : goTo("revisar"))}
              className="h-12 min-w-36 rounded-xl px-6 text-base font-bold"
            >
              {isEditing ? "Listo" : "Continuar"}
            </Button>
          </BottomBar>
        </>
      )}

      {step === "revisar" && (
        <>
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-4">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/60 bg-card py-2 pr-2 pl-4 shadow-sm">
              <div className="min-w-0">
                <p className="text-sm text-muted-foreground">Cliente</p>
                <p className="text-lg font-black leading-snug break-words">{draft.client?.name}</p>
              </div>
              <Button
                variant="ghost"
                onClick={() => goTo("cliente")}
                className="h-11 shrink-0 rounded-xl px-3 font-bold text-primary"
              >
                Cambiar
              </Button>
            </div>
            <div className="shrink-0 divide-y divide-border/40 rounded-2xl border border-border/60 bg-card shadow-sm">
              {[...draft.items].map(([productId, item]) => (
                <ReviewRow
                  key={productId}
                  name={productName(productId)}
                  item={item}
                  onChange={(next) => setItem(productId, next)}
                  onRemove={() => {
                    const items = new Map(draft.items);
                    items.delete(productId);
                    setDraft(draftKey, { ...draft, items });
                  }}
                />
              ))}
              <div className="p-3">
                <Button
                  variant="outline"
                  onClick={() => (isEditing ? goTo("productos") : navigate(-1))}
                  className="h-12 w-full gap-2 rounded-xl border-dashed text-base font-bold"
                >
                  <Plus className="size-5" />
                  Agregar más productos
                </Button>
              </div>
            </div>
          </div>
          <BottomBar label={`Total a cobrar · ${itemCount}`} total={total}>
            <Button
              disabled={isOffline || saveMutation.isPending || chosen.length === 0}
              onClick={handleSave}
              className="h-12 min-w-36 gap-2 rounded-xl px-6 text-base font-bold"
            >
              {saveMutation.isPending && <Loader2 className="size-5 animate-spin" />}
              {isOffline ? "Sin conexión" : "Guardar"}
            </Button>
          </BottomBar>
        </>
      )}
    </div>
  );
}

function BottomBar({ label, total, children }: { label: string; total: number; children: ReactNode }) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-xl font-black leading-tight">{formatChileanPeso(total)}</p>
      </div>
      {children}
    </div>
  );
}
