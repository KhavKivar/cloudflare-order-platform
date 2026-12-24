import httpClient from "@/lib/api-provider";
import type {
  PurchaseOrderDetail,
  PurchaseOrderDetailResponse,
} from "./get-purchase-order";

export type ProductQuantity = { productId: number; quantity: number };

export type LineQuantity = { lineId: number; quantity: number };

export type ProductAdjustment = ProductQuantity & { lines?: LineQuantity[] };

export const updatePurchaseOrderProducts = async (payload: {
  id: number;
  items: ProductAdjustment[];
}): Promise<PurchaseOrderDetail> => {
  const res = await httpClient.put(`/purchase_orders/${payload.id}/products`, {
    items: payload.items,
  });
  const data: PurchaseOrderDetailResponse = res.data;
  return data.purchaseOrder;
};

export type ProductAdjustmentPlan = {
  lineUpdates: LineQuantity[];
  lineDeletes: number[];
  cancelOrderIds: number[];
  surplusAdds: ProductQuantity[];
};

export const previewPurchaseOrderProducts = async (payload: {
  id: number;
  items: ProductAdjustment[];
}): Promise<ProductAdjustmentPlan> => {
  const res = await httpClient.post(`/purchase_orders/${payload.id}/products/preview`, {
    items: payload.items,
  });
  return res.data.plan;
};
