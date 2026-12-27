import { create } from "zustand";

import type { Client } from "@/features/client/api/client.schema";

export type NewOrderLine = { productId: number; quantity: number; pricePerUnit: number };

type NewOrderStore = {
  client: Client | null;
  lines: NewOrderLine[];
  setClient: (client: Client | null) => void;
  // Una cantidad de 0 o menos saca el producto del pedido.
  setQuantity: (productId: number, quantity: number, defaultPrice: number) => void;
  setPrice: (productId: number, pricePerUnit: number) => void;
  reset: () => void;
};

// Vive en memoria: si sales de la pantalla y vuelves, el pedido sigue a medio armar.
export const useNewOrderStore = create<NewOrderStore>((set) => ({
  client: null,
  lines: [],
  setClient: (client) => set({ client }),
  setQuantity: (productId, quantity, defaultPrice) =>
    set(({ lines }) => {
      if (quantity <= 0) return { lines: lines.filter((line) => line.productId !== productId) };
      if (!lines.some((line) => line.productId === productId)) {
        return { lines: [...lines, { productId, quantity, pricePerUnit: defaultPrice }] };
      }
      return {
        lines: lines.map((line) => (line.productId === productId ? { ...line, quantity } : line)),
      };
    }),
  setPrice: (productId, pricePerUnit) =>
    set(({ lines }) => ({
      lines: lines.map((line) => (line.productId === productId ? { ...line, pricePerUnit } : line)),
    })),
  reset: () => set({ client: null, lines: [] }),
}));
