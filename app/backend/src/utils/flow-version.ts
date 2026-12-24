export type FlowVersion = "old" | "new";

// Las apps con el frontend antiguo en caché no mandan versión: siguen viendo
// los pedidos y órdenes de siempre.
export const flowVersionOf = (value: string | undefined): FlowVersion =>
  value === "new" ? "new" : "old";
