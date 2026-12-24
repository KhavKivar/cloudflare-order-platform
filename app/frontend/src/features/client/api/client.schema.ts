import z from "zod";

export const clientSchema = z.object({
  id: z.string(),
  name: z.string(),
  localName: z.string(),
  address: z.string(),
  phone: z.string().nullable(),
  phoneId: z.string().nullable(),
});

export type Client = z.infer<typeof clientSchema>;
