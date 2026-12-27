import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { queryKeys } from "@/features/orders/config/constants";
import { createProduct } from "@/features/products/api/create-product";
import { ProductForm } from "@/features/products/components/product-form";

export default function ProductCreatePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { mutate, isPending } = useMutation({
    mutationFn: createProduct,
    onSuccess: () => {
      toast.success("Producto creado");
      queryClient.invalidateQueries({ queryKey: queryKeys.products });
      navigate("/product", { replace: true });
    },
    onError: () => toast.error("No se pudo crear el producto"),
  });

  return <ProductForm submitLabel="Crear producto" isSaving={isPending} onSubmit={(data) => mutate(data)} />;
}
