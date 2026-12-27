import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { toast } from "sonner";

import { ConfirmDeleteAction } from "@/components/confirm-delete-action";
import { Skeleton } from "@/components/ui/skeleton";
import { type Client, type ClientRequest, phoneFields } from "@/features/client/api/client.schema";
import { deleteClient } from "@/features/client/api/delete-client";
import { updateClient } from "@/features/client/api/update-client";
import { ClientForm } from "@/features/client/components/client-form";
import { mobileDigits } from "@/features/client/lib/client-phone";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { useGoBack } from "@/hooks/use-go-back";

export default function ClientEditPage() {
  const { id } = useParams();
  const { data, isPending } = useQuery({ queryKey: queryKeys.clients, queryFn: queryFns.clients });
  const client = data?.clients.find((c) => String(c.id) === id);

  if (isPending) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 pt-5">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-2xl" />
        ))}
      </div>
    );
  }
  if (!client) {
    return <p className="mt-16 text-center text-muted-foreground">Este cliente ya no existe</p>;
  }
  return <EditClient client={client} />;
}

function EditClient({ client }: { client: Client }) {
  const goBack = useGoBack("/client");
  const queryClient = useQueryClient();
  const savedPhone = mobileDigits(client.phone) ?? "";

  const finish = (message: string) => {
    toast.success(message);
    queryClient.invalidateQueries({ queryKey: queryKeys.clients });
    goBack();
  };

  const update = useMutation({
    mutationFn: (changes: Partial<ClientRequest>) => updateClient(client.id, changes),
    onSuccess: () => finish("Cliente actualizado"),
    onError: () =>
      toast.error("No se pudo guardar. Revisa que otro cliente no tenga el mismo teléfono."),
  });
  const remove = useMutation({
    mutationFn: () => deleteClient(client.id),
    onSuccess: () => finish("Cliente eliminado"),
    onError: (error) => toast.error(error.message),
  });

  return (
    <ClientForm
      defaultValues={{ localName: client.localName, address: client.address, phone: savedPhone }}
      submitLabel="Guardar cambios"
      isSaving={update.isPending}
      // El teléfono va solo si cambió: hay clientes con un identificador de WhatsApp que no hay que pisar.
      onSubmit={({ phone, ...changes }) =>
        update.mutate(phone === savedPhone ? changes : { ...changes, ...phoneFields(phone) })
      }
    >
      <div className="flex">
        <ConfirmDeleteAction
          title={`¿Eliminar a ${client.localName}?`}
          description="Se borra para siempre. Si ya tiene pedidos no se puede eliminar."
          isDeleting={remove.isPending}
          onConfirm={() => remove.mutate()}
        />
      </div>
    </ClientForm>
  );
}
