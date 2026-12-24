import httpClient from "@/lib/api-provider";
import type {
  PurchaseOrderDetail,
  PurchaseOrderDetailResponse,
} from "./get-purchase-order";

export type ProductQuantity = { productId: number; quantity: number };

export const updatePurchaseOrderProducts = async (payload: {
  id: number;
  items: ProductQuantity[];
}): Promise<PurchaseOrderDetail> => {
  const res = await httpClient.put(`/purchase_orders/${payload.id}/products`, {
    items: payload.items,
  });
  const data: PurchaseOrderDetailResponse = res.data;
  return data.purchaseOrder;
};

export type ProductAdjustmentPlan = {
  lineUpdates: { lineId: number; quantity: number }[];
  lineDeletes: number[];
  cancelOrderIds: number[];
  surplusAdds: ProductQuantity[];
};

export const previewPurchaseOrderProducts = async (payload: {
  id: number;
  items: ProductQuantity[];
}): Promise<ProductAdjustmentPlan> => {
  const res = await httpClient.post(`/purchase_orders/${payload.id}/products/preview`, {
    items: payload.items,
  });
  return res.data.plan;
};
