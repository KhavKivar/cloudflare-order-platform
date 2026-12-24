import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { getPurchaseOrderChanges } from "@/features/purchase-orders/api/get-purchase-order-changes";
import { purchaseOrderKeys } from "@/features/purchase-orders/config/constants";
import { describeChange, groupChanges } from "@/features/purchase-orders/lib/change-groups";
import { cn } from "@/lib/utils";

export function ChangesHistory({ purchaseOrderId }: { purchaseOrderId: number }) {
  const [showsAll, setShowsAll] = useState(false);
  const { data: changes, error } = useQuery({
    queryKey: purchaseOrderKeys.changes(purchaseOrderId),
    queryFn: () => getPurchaseOrderChanges(purchaseOrderId),
  });

  if (error && !changes) {
    return (
      <p className="px-1 text-sm text-muted-foreground">No se pudo cargar el historial de cambios.</p>
    );
  }
  if (!changes?.length) {
    return <p className="px-1 py-4 text-sm text-muted-foreground">Todavía no hay cambios.</p>;
  }

  const groups = groupChanges(changes);

  return (
    <section className="flex flex-col gap-3">
      {(showsAll ? groups : groups.slice(0, 1)).map((group) => (
        <article key={group.id} className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
          <p className="border-b border-border/40 bg-muted/40 px-4 py-2.5 text-sm font-bold first-letter:uppercase">
            {new Date(group.createdAt).toLocaleString("es-CL", {
              weekday: "long",
              day: "numeric",
              month: "long",
              hour: "2-digit",
              minute: "2-digit",
              hourCycle: "h23",
            })}
          </p>
          <div className="divide-y divide-border/40">
            {group.orders.map((order) => (
              <div key={order.orderId} className="px-4 py-3">
                <p className="text-base font-black leading-snug break-words">{order.name}</p>
                <p className="text-sm text-muted-foreground">Pedido #{order.orderId}</p>
                <ul className="mt-2 flex flex-col gap-2">
                  {order.changes.map((change) => (
                    <li key={change.id}>
                      <p className="text-sm leading-snug break-words">{change.productName}</p>
                      <p
                        className={cn(
                          "text-sm font-bold",
                          change.quantityAfter < change.quantityBefore
                            ? "text-destructive"
                            : "text-emerald-700 dark:text-emerald-400",
                        )}
                      >
                        {describeChange(change)}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </article>
      ))}
      {groups.length > 1 && (
        <Button
          variant="outline"
          onClick={() => setShowsAll(!showsAll)}
          className="h-11 w-full rounded-xl text-sm font-bold"
        >
          {showsAll ? "Ver solo el último cambio" : `Ver cambios anteriores (${groups.length - 1})`}
        </Button>
      )}
    </section>
  );
}
