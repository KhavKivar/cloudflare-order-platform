import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { phoneFields } from "@/features/client/api/client.schema";
import { createClient } from "@/features/client/api/create-client";
import { ClientForm } from "@/features/client/components/client-form";
import { queryKeys } from "@/features/orders/config/constants";

const EMPTY_CLIENT = { localName: "", address: "", phone: "" };

export default function ClientCreatePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { mutate, isPending } = useMutation({
    mutationFn: createClient,
    onSuccess: () => {
      toast.success("Cliente creado");
      queryClient.invalidateQueries({ queryKey: queryKeys.clients });
      navigate("/client", { replace: true });
    },
    onError: (error) => {
      const isTaken = axios.isAxiosError(error) && error.response?.status === 409;
      toast.error(isTaken ? "Ya hay un cliente con ese teléfono" : "No se pudo crear el cliente");
    },
  });

  return (
    <ClientForm
      defaultValues={EMPTY_CLIENT}
      submitLabel="Crear cliente"
      isSaving={isPending}
      onSubmit={({ phone, ...client }) => mutate({ ...client, ...phoneFields(phone) })}
    />
  );
}
