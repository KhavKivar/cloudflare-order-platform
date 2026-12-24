import { infiniteQueryOptions } from "@tanstack/react-query";

import { getPurchaseOrders } from "@/features/purchase-orders/api/get-purchase-orders";
import { purchaseOrderKeys } from "@/features/purchase-orders/config/constants";

export const purchaseOrderListQuery = infiniteQueryOptions({
  queryKey: purchaseOrderKeys.list(),
  queryFn: ({ pageParam }) => getPurchaseOrders({ pageParam }),
  initialPageParam: undefined as number | undefined,
  getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
});
