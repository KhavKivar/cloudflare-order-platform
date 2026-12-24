import { create } from "zustand";

export type OrderFormItem = { quantity: number; pricePerUnit: number };

export type OrderFormDraft = {
  client: { id: number; name: string } | null;
  // Un producto en 0 sigue aquí para que su fila no desaparezca bajo el dedo;
  // al guardar se descarta.
  items: ReadonlyMap<number, OrderFormItem>;
};

type OrderFormStore = {
  drafts: Record<string, OrderFormDraft>;
  setDraft: (key: string, draft: OrderFormDraft) => void;
  clearDraft: (key: string) => void;
};

// Fuera de la página: si se sale sin querer, el pedido a medio hacer no se pierde.
export const useOrderFormStore = create<OrderFormStore>((set) => ({
  drafts: {},
  setDraft: (key, draft) => set(({ drafts }) => ({ drafts: { ...drafts, [key]: draft } })),
  clearDraft: (key) =>
    set(({ drafts }) => {
      const next = { ...drafts };
      delete next[key];
      return { drafts: next };
    }),
}));
