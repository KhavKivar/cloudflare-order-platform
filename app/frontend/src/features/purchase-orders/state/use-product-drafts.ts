import { create } from "zustand";

import type { LineQuantity } from "@/features/purchase-orders/api/update-purchase-order-products";

export type ProductDraft = { quantity: number; lines?: LineQuantity[] };

// Map y no objeto: conserva el orden en que se agregaron los productos.
type Draft = ReadonlyMap<number, ProductDraft>;

type ProductDraftsStore = {
  drafts: Record<number, Draft>;
  setProduct: (purchaseOrderId: number, productId: number, product: ProductDraft) => void;
  resetProduct: (purchaseOrderId: number, productId: number) => void;
  clearDraft: (purchaseOrderId: number) => void;
};

// Fuera de la página: en el teléfono es fácil volver atrás sin querer, y los
// cambios sin guardar siguen ahí al entrar de nuevo.
export const useProductDraftsStore = create<ProductDraftsStore>((set) => ({
  drafts: {},
  setProduct: (purchaseOrderId, productId, product) =>
    set(({ drafts }) => ({
      drafts: {
        ...drafts,
        [purchaseOrderId]: new Map(drafts[purchaseOrderId]).set(productId, product),
      },
    })),
  resetProduct: (purchaseOrderId, productId) =>
    set(({ drafts }) => {
      const draft = new Map(drafts[purchaseOrderId]);
      draft.delete(productId);
      return { drafts: { ...drafts, [purchaseOrderId]: draft } };
    }),
  clearDraft: (purchaseOrderId) =>
    set(({ drafts }) => ({ drafts: { ...drafts, [purchaseOrderId]: new Map() } })),
}));
