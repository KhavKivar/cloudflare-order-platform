import { create } from "zustand";

import type { Client } from "@/features/client/api/client.schema";

export type NewOrderLine = { productId: number; quantity: number; pricePerUnit: number };

// Un producto va una sola vez: guardarlo de nuevo reemplaza su cantidad y precio.
export const withLine = (lines: NewOrderLine[], line: NewOrderLine) =>
  lines.some((l) => l.productId === line.productId)
    ? lines.map((l) => (l.productId === line.productId ? line : l))
    : [...lines, line];

export const withoutLine = (lines: NewOrderLine[], productId: number) =>
  lines.filter((line) => line.productId !== productId);

type NewOrderStore = {
  client: Client | null;
  lines: NewOrderLine[];
  setClient: (client: Client | null) => void;
  saveLine: (line: NewOrderLine) => void;
  removeLine: (productId: number) => void;
  reset: () => void;
};

// Vive en memoria: si sales de la pantalla y vuelves, el pedido sigue a medio armar.
export const useNewOrderStore = create<NewOrderStore>((set) => ({
  client: null,
  lines: [],
  setClient: (client) => set({ client }),
  saveLine: (line) => set(({ lines }) => ({ lines: withLine(lines, line) })),
  removeLine: (productId) => set(({ lines }) => ({ lines: withoutLine(lines, productId) })),
  reset: () => set({ client: null, lines: [] }),
}));
