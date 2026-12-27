import httpClient from "@/lib/api-provider";
import type { ClientRequest } from "./client.schema";

export const updateClient = async (
  id: number | string,
  changes: Partial<ClientRequest>,
): Promise<void> => {
  await httpClient.patch(`/clients/${id}`, changes);
};
