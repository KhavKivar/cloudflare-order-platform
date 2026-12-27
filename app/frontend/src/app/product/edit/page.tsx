import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { toast } from "sonner";

import { Skeleton } from "@/components/ui/skeleton";
import { queryKeys } from "@/features/orders/config/constants";
import { getProducts } from "@/features/products/api/get-products";
import type { CreateProductDto } from "@/features/products/api/product.schema";
import { updateProduct } from "@/features/products/api/update-product";
import { ProductForm } from "@/features/products/components/product-form";
import { useGoBack } from "@/hooks/use-go-back";

export default function ProductEditPage() {
  const productId = Number(useParams().id);
  const goBack = useGoBack("/product");
  const queryClient = useQueryClient();

  const { data, isPending: isLoading } = useQuery({
    queryKey: queryKeys.products,
    queryFn: getProducts,
  });
  const product = data?.products.find((p) => p.id === productId);

  const { mutate, isPending } = useMutation({
    mutationFn: (changes: CreateProductDto) => updateProduct(productId, changes),
    onSuccess: () => {
      toast.success("Producto actualizado");
      queryClient.invalidateQueries({ queryKey: queryKeys.products });
      goBack();
    },
    onError: () => toast.error("No se pudo guardar el producto"),
  });

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 pt-5">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-2xl" />
        ))}
      </div>
    );
  }
  if (!product) {
    return <p className="mt-16 text-center text-muted-foreground">Este producto ya no existe</p>;
  }
  return (
    <ProductForm
      product={product}
      submitLabel="Guardar cambios"
      isSaving={isPending}
      onSubmit={(changes) => mutate(changes)}
    />
  );
}
