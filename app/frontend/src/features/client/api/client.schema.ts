import z from "zod";

import { mobileDigits } from "@/features/client/lib/client-phone";

export const clientSchema = z.object({
  id: z.string(),
  name: z.string(),
  localName: z.string(),
  address: z.string(),
  phone: z.string().nullable(),
  phoneId: z.string().nullable(),
});

export type Client = z.infer<typeof clientSchema>;

export const ClientFormSchema = z.object({
  // La API exige 4 letras como mínimo.
  localName: z.string().trim().min(4, "Escribe el nombre, con 4 letras o más"),
  address: z.string().trim().min(1, "Falta la dirección"),
  phone: z
    .string()
    .trim()
    .transform((phone) => mobileDigits(phone) ?? phone)
    .pipe(z.literal("").or(z.string().regex(/^9\d{8}$/, "Son 9 dígitos y parte con 9"))),
});

export type ClientFormInput = z.input<typeof ClientFormSchema>;
export type ClientFormValues = z.output<typeof ClientFormSchema>;

// Sin teléfono se manda null: la base exige teléfonos únicos y un "" chocaría con otro cliente sin teléfono.
export const phoneFields = (digits: string) => {
  const phone = digits ? `56${digits}` : null;
  return { phone, phoneId: phone };
};

export type ClientRequest = {
  localName: string;
  address: string;
  phone: string | null;
  phoneId: string | null;
};
