import { useQuery } from "@tanstack/react-query";

import { getPurchaseOrderChanges } from "@/features/purchase-orders/api/get-purchase-order-changes";
import { purchaseOrderKeys } from "@/features/purchase-orders/config/constants";

export function ChangesHistory({ purchaseOrderId }: { purchaseOrderId: number }) {
  const { data: changes, error } = useQuery({
    queryKey: purchaseOrderKeys.changes(purchaseOrderId),
    queryFn: () => getPurchaseOrderChanges(purchaseOrderId),
  });

  if (error && !changes) {
    return (
      <p className="px-1 text-sm text-muted-foreground">No se pudo cargar el historial de cambios.</p>
    );
  }
  if (!changes?.length) return null;

  return (
    <details className="rounded-2xl border border-border/60 bg-card shadow-sm">
      <summary className="flex min-h-12 cursor-pointer items-center px-4 text-base font-black touch-manipulation">
        Historial de cambios ({changes.length})
      </summary>
      <ul className="divide-y divide-border/40 border-t border-border/40 px-4">
        {changes.map((change) => (
          <li key={change.id} className="flex items-start justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="text-sm font-bold leading-snug break-words">{change.productName}</p>
              <p className="mt-0.5 text-sm text-muted-foreground break-words">
                {change.localName ?? "Cliente"} · #{change.orderId}
              </p>
              <p className="text-sm text-muted-foreground">
                {new Date(change.createdAt).toLocaleString("es-CL", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
            <span className="shrink-0 text-base font-black">
              {change.quantityBefore} → {change.quantityAfter}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
