import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";

import { SaveBar } from "@/components/save-bar";
import { TextField } from "@/components/text-field";
import {
  type ClientFormInput,
  ClientFormSchema,
  type ClientFormValues,
} from "@/features/client/api/client.schema";

type Props = {
  defaultValues: ClientFormValues;
  submitLabel: string;
  isSaving: boolean;
  onSubmit: (values: ClientFormValues) => void;
  children?: ReactNode;
};

export function ClientForm({ defaultValues, submitLabel, isSaving, onSubmit, children }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ClientFormInput, unknown, ClientFormValues>({
    resolver: zodResolver(ClientFormSchema),
    defaultValues,
  });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mx-auto flex max-w-2xl flex-col gap-5 px-4 pt-5 pb-28"
    >
      <TextField
        label="Nombre del local"
        placeholder="Ej: Botillería Central"
        error={errors.localName?.message}
        {...register("localName")}
      />
      <TextField
        label="Dirección"
        placeholder="Ej: Av. Brasil 1234"
        error={errors.address?.message}
        {...register("address")}
      />
      <TextField
        label="Teléfono (opcional)"
        leading="+56"
        type="tel"
        placeholder="9 1234 5678"
        error={errors.phone?.message}
        {...register("phone")}
      />
      {children}
      <SaveBar label={submitLabel} isSaving={isSaving} />
    </form>
  );
}
