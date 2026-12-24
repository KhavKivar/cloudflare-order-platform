import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { queryKeys } from "@/features/orders/config/constants";
import { getProducts } from "@/features/products/api/get-products";
import type { Product } from "@/features/products/api/product.schema";
import { ProductPicker } from "@/features/products/components/product-picker";
import { purchaseOrderFns, purchaseOrderKeys } from "@/features/purchase-orders/config/constants";
import { is200mlProduct } from "@/features/purchase-orders/lib/quantity-format";
import { useProductDraftsStore } from "@/features/purchase-orders/state/use-product-drafts";

export default function PurchaseOrderSelectProductPage() {
  const navigate = useNavigate();
  const purchaseOrderId = Number(useParams().id);
  const draft = useProductDraftsStore((state) => state.drafts[purchaseOrderId]);

  const { data: productsData, isPending } = useQuery({
    queryKey: queryKeys.products,
    queryFn: getProducts,
  });
  const { data: purchaseOrder } = useQuery({
    queryKey: purchaseOrderKeys.detail(purchaseOrderId),
    queryFn: purchaseOrderFns.detail(purchaseOrderId),
  });

  const includedIds = new Set([
    ...Object.keys(draft ?? {}).map(Number),
    ...(purchaseOrder?.orders ?? []).flatMap((order) => order.lines.map((line) => line.productId)),
  ]);

  const handleSelect = (product: Product) => {
    useProductDraftsStore
      .getState()
      .setQuantity(
        purchaseOrderId,
        product.id,
        is200mlProduct(product.sizeMl, product.name) ? product.batchSize : 1,
      );
    toast.success(`${product.name} agregado`);
    navigate(-1);
  };

  return (
    <ProductPicker
      products={(productsData?.products ?? []).filter((product) => !includedIds.has(product.id))}
      isPending={isPending || !purchaseOrder}
      priceField="buyPriceSupplier"
      priceLabel="Precio de compra"
      onSelect={handleSelect}
    />
  );
}
