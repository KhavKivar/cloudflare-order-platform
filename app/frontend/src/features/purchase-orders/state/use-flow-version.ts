import { create } from "zustand";
import { persist } from "zustand/middleware";

export type FlowVersion = "old" | "new";

type FlowVersionStore = {
  version: FlowVersion;
  setVersion: (version: FlowVersion) => void;
};

export const useFlowVersionStore = create<FlowVersionStore>()(
  persist(
    (set) => ({
      version: "old",
      setVersion: (version) => set({ version }),
    }),
    { name: "purchase-order-flow-version" },
  ),
);
