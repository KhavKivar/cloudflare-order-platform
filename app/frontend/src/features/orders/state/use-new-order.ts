import { create } from "zustand";

import type { Client } from "@/features/client/api/client.schema";

export type NewOrderLine = { productId: number; quantity: number; pricePerUnit: number };

type NewOrderStore = {
  client: Client | null;
  lines: NewOrderLine[];
  setClient: (client: Client | null) => void;
  // Un producto va una sola vez: guardarlo de nuevo reemplaza su cantidad y precio.
  saveLine: (line: NewOrderLine) => void;
  removeLine: (productId: number) => void;
  reset: () => void;
};

// Vive en memoria: si sales de la pantalla y vuelves, el pedido sigue a medio armar.
export const useNewOrderStore = create<NewOrderStore>((set) => ({
  client: null,
  lines: [],
  setClient: (client) => set({ client }),
  saveLine: (line) =>
    set(({ lines }) => ({
      lines: lines.some((l) => l.productId === line.productId)
        ? lines.map((l) => (l.productId === line.productId ? line : l))
        : [...lines, line],
    })),
  removeLine: (productId) =>
    set(({ lines }) => ({ lines: lines.filter((line) => line.productId !== productId) })),
  reset: () => set({ client: null, lines: [] }),
}));
