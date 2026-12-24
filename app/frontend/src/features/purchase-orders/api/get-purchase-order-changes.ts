import httpClient from "@/lib/api-provider";

export type PurchaseOrderChange = {
  id: number;
  createdAt: string;
  orderId: number;
  localName: string | null;
  productName: string;
  quantityBefore: number;
  quantityAfter: number;
};

export const getPurchaseOrderChanges = async (id: number): Promise<PurchaseOrderChange[]> => {
  const res = await httpClient.get(`/purchase_orders/${id}/changes`);
  return res.data.changes;
};
