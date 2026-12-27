import { useQuery } from "@tanstack/react-query";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";

import { Skeleton } from "@/components/ui/skeleton";
import { OrderLineForm } from "@/features/orders/components/order-line-form";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { lastPurchaseOf } from "@/features/orders/lib/client-history";
import { orderFormPath, useOrderForm } from "@/features/orders/state/order-form-context";

export default function OrderAmountPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const productId = Number(useParams().productId);
  const { orderId, localName, lines, saveLine, removeLine } = useOrderForm();

  const productsQuery = useQuery({ queryKey: queryKeys.products, queryFn: queryFns.products });
  const ordersQuery = useQuery({ queryKey: queryKeys.orders, queryFn: queryFns.orders });

  if (localName === null) return <Navigate to={orderFormPath(orderId)} replace />;
  if (productsQuery.isPending || ordersQuery.isPending) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-4">
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const product = productsQuery.data?.products.find((p) => p.id === productId);
  if (!product) return <Navigate to={orderFormPath(orderId)} replace />;

  // Al editar, el mismo pedido no cuenta como "la última vez".
  const otherOrders = (ordersQuery.data?.orders ?? []).filter((order) => order.orderId !== orderId);

  // Se llega desde el catálogo o tocando el producto ya puesto en el pedido.
  const fromCatalog = location.state?.fromCatalog === true;
  const backToOrder = () => navigate(fromCatalog ? -2 : -1);

  return (
    <OrderLineForm
      product={product}
      line={lines.find((line) => line.productId === productId)}
      lastPurchase={lastPurchaseOf(productId, localName, otherOrders)}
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
