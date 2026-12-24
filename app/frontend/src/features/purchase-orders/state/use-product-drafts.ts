import { create } from "zustand";

import type { LineQuantity } from "@/features/purchase-orders/api/update-purchase-order-products";

// `lines`: cuánto queda para cada cliente. `extra`: lo que se pide además para la distribuidora.
export type ProductDraft = { lines: LineQuantity[]; extra: number };

// Map y no objeto: conserva el orden en que se agregaron los productos.
export type ProductDrafts = ReadonlyMap<number, ProductDraft>;

export const NO_DRAFTS: ProductDrafts = new Map();

type ProductDraftsStore = {
  drafts: Record<number, ProductDrafts>;
  setProduct: (purchaseOrderId: number, productId: number, product: ProductDraft) => void;
  resetProduct: (purchaseOrderId: number, productId: number) => void;
  dropEmptyProducts: (purchaseOrderId: number) => void;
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
  // Productos nuevos que se agregaron y se dejaron en 0.
  dropEmptyProducts: (purchaseOrderId) =>
    set(({ drafts }) => ({
      drafts: {
        ...drafts,
        [purchaseOrderId]: new Map(
          [...(drafts[purchaseOrderId] ?? NO_DRAFTS)].filter(
            ([, { lines, extra }]) => lines.length > 0 || extra > 0,
          ),
        ),
      },
    })),
  clearDraft: (purchaseOrderId) =>
    set(({ drafts }) => ({ drafts: { ...drafts, [purchaseOrderId]: new Map() } })),
}));
