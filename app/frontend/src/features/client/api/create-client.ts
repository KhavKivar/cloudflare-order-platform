import httpClient from "@/lib/api-provider";
import z from "zod";
import type { Client } from "./client.schema";

export const CreateClientDtoSchema = z.object({
  localName: z.string().nonempty("El nombre del local es obligatorio"),
  address: z.string().nonempty("La direccion es obligatoria"),
  phone: z
    .string()
    .regex(/^9\d{8}$/, "Ingresá solo los 9 dígitos (ej: 912345678)")
    .or(z.literal("")),
});

export type CreateClientDto = z.infer<typeof CreateClientDtoSchema>;

// Sin teléfono se manda null: la base exige teléfonos únicos y un "" chocaría con otro cliente sin teléfono.
export type CreateClientRequest = Omit<CreateClientDto, "phone"> & {
  phone: string | null;
  phoneId: string | null;
};

export const createClient = async (
  createdDto: CreateClientRequest,
): Promise<Client> => {
  const res = await httpClient.post("/clients", createdDto);

  return res.data;
};
