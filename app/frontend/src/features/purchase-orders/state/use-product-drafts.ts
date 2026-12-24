import { create } from "zustand";

type Draft = Record<number, number>;

type ProductDraftsStore = {
  drafts: Record<number, Draft>;
  setQuantity: (purchaseOrderId: number, productId: number, quantity: number) => void;
  clearDraft: (purchaseOrderId: number) => void;
};

// Fuera de la página: en el teléfono es fácil volver atrás sin querer, y los
// cambios sin guardar siguen ahí al entrar de nuevo.
export const useProductDraftsStore = create<ProductDraftsStore>((set) => ({
  drafts: {},
  setQuantity: (purchaseOrderId, productId, quantity) =>
    set(({ drafts }) => ({
      drafts: {
        ...drafts,
        [purchaseOrderId]: { ...drafts[purchaseOrderId], [productId]: Math.max(0, quantity) },
      },
    })),
  clearDraft: (purchaseOrderId) =>
    set(({ drafts }) => ({ drafts: { ...drafts, [purchaseOrderId]: {} } })),
}));
