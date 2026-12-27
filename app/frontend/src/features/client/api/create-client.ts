import httpClient from "@/lib/api-provider";
import type { ClientRequest } from "./client.schema";

export const createClient = async (client: ClientRequest): Promise<void> => {
  await httpClient.post("/clients", client);
};
