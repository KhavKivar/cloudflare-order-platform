import { useQuery } from "@tanstack/react-query";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";

import { Skeleton } from "@/components/ui/skeleton";
import { OrderLineForm } from "@/features/orders/components/order-line-form";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { lastPurchaseOf } from "@/features/orders/lib/client-history";
import { useNewOrderStore } from "@/features/orders/state/use-new-order";

export default function NewOrderAmountPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const productId = Number(useParams().productId);
  const { client, lines, saveLine, removeLine } = useNewOrderStore();

  const productsQuery = useQuery({ queryKey: queryKeys.products, queryFn: queryFns.products });
  const ordersQuery = useQuery({ queryKey: queryKeys.orders, queryFn: queryFns.orders });

  if (!client) return <Navigate to="/order/new" replace />;
  if (productsQuery.isPending || ordersQuery.isPending) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-4">
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const product = productsQuery.data?.products.find((p) => p.id === productId);
  if (!product) return <Navigate to="/order/new" replace />;

  // Se llega desde el catálogo o tocando el producto ya puesto en el pedido.
  const fromCatalog = location.state?.fromCatalog === true;
  const backToOrder = () => navigate(fromCatalog ? -2 : -1);

  return (
    <OrderLineForm
      product={product}
      line={lines.find((line) => line.productId === productId)}
      lastPurchase={lastPurchaseOf(productId, client, ordersQuery.data?.orders ?? [])}
      onSave={(amounts) => {
        saveLine({ productId, ...amounts });
        backToOrder();
      }}
      onSaveAndContinue={
        fromCatalog
          ? (amounts) => {
              saveLine({ productId, ...amounts });
              navigate(-1);
            }
          : undefined
      }
      onRemove={() => {
        removeLine(productId);
        backToOrder();
      }}
    />
  );
}
