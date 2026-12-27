import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { SaveBar } from "@/components/save-bar";
import { TextField } from "@/components/text-field";
import {
  type CreateProductDto,
  CreateProductDtoSchema,
  PRODUCT_TYPES,
  type Product,
} from "@/features/products/api/product.schema";
import { PRODUCT_TYPE_LABELS } from "@/features/products/lib/product-type";
import { cn } from "@/lib/utils";

type Props = {
  product?: Product;
  submitLabel: string;
  isSaving: boolean;
  onSubmit: (data: CreateProductDto) => void;
};

const optionalNumber = (value: unknown) =>
  value === "" || value == null || Number.isNaN(Number(value)) ? null : Number(value);

export function ProductForm({ product, submitLabel, isSaving, onSubmit }: Props) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateProductDto>({
    resolver: zodResolver(CreateProductDtoSchema),
    defaultValues: {
      name: product?.name ?? "",
      type: product?.type as CreateProductDto["type"] | undefined,
      sizeMl: product?.sizeMl ?? undefined,
      sellPriceClient: product?.sellPriceClient,
      buyPriceSupplier: product?.buyPriceSupplier,
      description: product?.description ?? "",
      batchSize: product?.batchSize ?? 12,
    },
  });
  const type = watch("type");

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mx-auto flex max-w-2xl flex-col gap-5 px-4 pt-5 pb-28"
    >
      <TextField
        label="Nombre"
        placeholder="Ej: Whisky Jack Daniel N°7 1 Lt"
        error={errors.name?.message}
        {...register("name")}
      />

      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Precio de venta"
          leading="$"
          type="number"
          inputMode="numeric"
          error={errors.sellPriceClient?.message}
          {...register("sellPriceClient", { valueAsNumber: true })}
        />
        <TextField
          label="Precio de compra"
          leading="$"
          type="number"
          inputMode="numeric"
          error={errors.buyPriceSupplier?.message}
          {...register("buyPriceSupplier", { valueAsNumber: true })}
        />
      </div>

      <div role="group" aria-labelledby="product-type">
        <p id="product-type" className="mb-2 text-sm font-bold text-muted-foreground">
          Tipo
        </p>
        <div className="grid grid-cols-3 gap-2">
          {PRODUCT_TYPES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={type === option}
              onClick={() => setValue("type", option, { shouldValidate: true })}
              className={cn(
                "h-12 rounded-xl border text-sm font-bold touch-manipulation",
                type === option
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/60 bg-card active:bg-muted",
              )}
            >
              {PRODUCT_TYPE_LABELS[option]}
            </button>
          ))}
        </div>
        {errors.type && (
          <p className="mt-1.5 px-1 text-sm font-medium text-destructive">{errors.type.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Tamaño en ml (opcional)"
          type="number"
          inputMode="numeric"
          error={errors.sizeMl?.message}
          {...register("sizeMl", { setValueAs: optionalNumber })}
        />
        <TextField
          label="Unidades por caja"
          type="number"
          inputMode="numeric"
          error={errors.batchSize?.message}
          {...register("batchSize", { valueAsNumber: true })}
        />
      </div>

      <TextField label="Descripción (opcional)" {...register("description")} />

      <SaveBar label={submitLabel} isSaving={isSaving} />
    </form>
  );
}
