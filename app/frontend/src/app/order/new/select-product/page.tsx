import { useLocation, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";

import httpClient from "@/lib/api-provider";
import type { Product as OrderProduct } from "@/features/orders/api/product.schema";
import { useOrderDraftStore } from "@/features/orders/state/use-order-draft";
import type { Product } from "@/features/products/api/product.schema";
import { ProductPicker } from "@/features/products/components/product-picker";

type ProductQuery = { products: Product[] };

export default function SelectProductPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setDraft } = useOrderDraftStore();

  const { data, isPending } = useQuery<ProductQuery>({
    queryKey: ["products"],
    queryFn: () => httpClient.get("/products").then((res) => res.data),
  });

  const handleSelect = (product: Product) => {
    setDraft({
      ...(location.state ?? {}),
      selectProduct: product as unknown as OrderProduct,
    });
    navigate(-1);
  };

  return (
    <ProductPicker
      products={data?.products ?? []}
      isPending={isPending}
      priceField="sellPriceClient"
      priceLabel="Precio sugerido"
      onSelect={handleSelect}
    />
  );
}
