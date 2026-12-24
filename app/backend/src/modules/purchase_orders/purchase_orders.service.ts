import { and, desc, eq, inArray, lt, ne } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { DrizzleD1Database } from "drizzle-orm/d1";
import {
  clients,
  orderLines,
  orders,
  products,
  purchaseOrderChanges,
  purchaseOrders,
} from "../../db/schema.js";
import { PRODUCT_NOT_FOUND } from "../../utils/error_enum.js";
import type { FlowVersion } from "../../utils/flow-version.js";
import { orderStatusFor, orderStatusesToSync } from "./order-status-sync.js";
import {
  type PlanOrder,
  planProductAdjustments,
} from "./plan-product-adjustments.js";
import {
  CreatePurchaseOrderInput,
  OrderPurchaseListItem,
  PurchaseOrderDetail,
  PurchaseOrderDetailOrder,
  PurchaseOrderProductsUpdateInput,
  PurchaseOrderStatusUpdateInput,
} from "./purchase_order.schema.js";

// Distribuidora Viviana: recibe lo que se compra de más en cada orden de compra.
const SURPLUS_CLIENT_ID = 212;

export class PurchaseOrderService {
  constructor(private readonly db: DrizzleD1Database<any>) {}

  async listPurchaseOrders(params: {
    version: FlowVersion;
    limit?: number;
    cursor?: number;
  }): Promise<{ orders: OrderPurchaseListItem[]; nextCursor: number | null }> {
    const limit = params.limit ?? 15;

    const pageIds = await this.db
      .select({ id: purchaseOrders.id })
      .from(purchaseOrders)
      .where(
        and(
          eq(purchaseOrders.version, params.version),
          params.cursor ? lt(purchaseOrders.id, params.cursor) : undefined,
        ),
      )
      .orderBy(desc(purchaseOrders.id))
      .limit(limit)
      .all();

    if (pageIds.length === 0) return { orders: [], nextCursor: null };

    const ids = pageIds.map((r) => r.id);

    const rows = await this.db
      .select({
        createdAt: purchaseOrders.createdAt,
        purchaseOrderId: purchaseOrders.id,
        status: purchaseOrders.status,
        productId: orderLines.productId,
        productName: products.name,
        orderId: orders.id,
        sellPriceClient: orderLines.pricePerUnit,
        buyPriceSupplier: orderLines.buyPriceSupplier,
        quantity: orderLines.quantity,
        lineTotal: orderLines.lineTotal,
        sizeMl: products.sizeMl,
        batchSize: products.batchSize,
      })
      .from(purchaseOrders)
      .leftJoin(orders, eq(orders.purchaseOrderId, purchaseOrders.id))
      .leftJoin(orderLines, eq(orders.id, orderLines.orderId))
      .leftJoin(products, eq(orderLines.productId, products.id))
      .where(inArray(purchaseOrders.id, ids))
      .orderBy(desc(purchaseOrders.id))
      .all();

    const ordersMap = new Map<number, OrderPurchaseListItem>();

    for (const row of rows) {
      let purchaseOrder = ordersMap.get(row.purchaseOrderId);
      if (!purchaseOrder) {
        purchaseOrder = {
          purchaseOrderId: row.purchaseOrderId,
          createdAt: row.createdAt,
          status: (row.status ?? "pending") as OrderPurchaseListItem["status"],
          lines: [],
        };
        ordersMap.set(row.purchaseOrderId, purchaseOrder);
      }

      if (
        !row.lineTotal ||
        !row.buyPriceSupplier ||
        !row.sellPriceClient ||
        !row.quantity
      ) {
        continue;
      }

      purchaseOrder.lines.push({
        productId: row.productId,
        productName: row.productName,
        lineTotal: row.lineTotal,
        buyPriceSupplier: row.buyPriceSupplier,
        sellPriceClient: row.sellPriceClient,
        quantity: row.quantity,
        sizeMl: row.sizeMl ?? null,
        batchSize: row.batchSize ?? null,
      });
    }

    const nextCursor = pageIds.length === limit ? Math.min(...ids) : null;
    return { orders: Array.from(ordersMap.values()), nextCursor };
  }

  async updatePurchaseOrderStatus(
    purchaseOrderId: number,
    input: PurchaseOrderStatusUpdateInput,
  ) {
    const [current] = await this.db
      .select({ status: purchaseOrders.status, version: purchaseOrders.version })
      .from(purchaseOrders)
      .where(eq(purchaseOrders.id, purchaseOrderId))
      .all();
    if (!current) return null;

    const updatePurchaseOrder = this.db
      .update(purchaseOrders)
      .set({ status: input.status })
      .where(eq(purchaseOrders.id, purchaseOrderId))
      .returning();
    const toSync =
      current.version === "new" ? orderStatusesToSync(current.status, input.status) : [];
    if (toSync.length === 0) return (await updatePurchaseOrder)[0];

    const [updated] = await this.db.batch([
      updatePurchaseOrder,
      this.db
        .update(orders)
        .set({ status: orderStatusFor(input.status) })
        .where(
          and(eq(orders.purchaseOrderId, purchaseOrderId), inArray(orders.status, toSync)),
        ),
    ]);
    return updated[0];
  }

  async updatePurchaseOrder(
    purchaseOrderId: number,
    input: CreatePurchaseOrderInput,
  ) {
    try {
      await this.db
        .update(orders)
        .set({ purchaseOrderId: null })
        .where(eq(orders.purchaseOrderId, purchaseOrderId));

      if (input.orderListIds.length > 0) {
        await this.db
          .update(orders)
          .set({ purchaseOrderId: purchaseOrderId })
          .where(inArray(orders.id, input.orderListIds));
      }

      return {
        message: "Purchase order updated successfully",
        id: purchaseOrderId,
      };
    } catch (error) {
      console.error("Error updating purchase order:", error);
      throw error;
    }

  }

  async planPurchaseOrderProducts(
    purchaseOrderId: number,
    input: PurchaseOrderProductsUpdateInput,
  ) {
    const found = await this.db
      .select({ version: purchaseOrders.version, status: purchaseOrders.status })
      .from(purchaseOrders)
      .where(eq(purchaseOrders.id, purchaseOrderId))
      .all();
    if (found.length === 0) return null;

    const rows = await this.db
      .select({
        orderId: orders.id,
        clientId: orders.clientId,
        createdAt: orders.createdAt,
        lineId: orderLines.id,
        productId: orderLines.productId,
        quantity: orderLines.quantity,
      })
      .from(orders)
      .innerJoin(orderLines, eq(orderLines.orderId, orders.id))
      .where(
        and(
          eq(orders.purchaseOrderId, purchaseOrderId),
          ne(orders.status, "cancelled"),
        ),
      )
      .all();

    const ordersMap = new Map<number, PlanOrder>();
    for (const row of rows) {
      let order = ordersMap.get(row.orderId);
      if (!order) {
        order = {
          orderId: row.orderId,
          clientId: row.clientId,
          createdAt: row.createdAt,
          lines: [],
        };
        ordersMap.set(row.orderId, order);
      }
      order.lines.push({
        lineId: row.lineId,
        productId: row.productId,
        quantity: row.quantity,
      });
    }
    const planOrders = Array.from(ordersMap.values());
    const plan = planProductAdjustments(
      planOrders,
      input.items,
      SURPLUS_CLIENT_ID,
    );
    return { plan, planOrders, ...found[0] };
  }

  async updatePurchaseOrderProducts(
    purchaseOrderId: number,
    input: PurchaseOrderProductsUpdateInput,
  ): Promise<PurchaseOrderDetail | null> {
    const planned = await this.planPurchaseOrderProducts(purchaseOrderId, input);
    if (!planned) return null;
    const { plan, planOrders, version, status } = planned;

    const statements: BatchItem<"sqlite">[] = plan.lineUpdates.map((update) =>
      this.db
        .update(orderLines)
        .set({ quantity: update.quantity })
        .where(eq(orderLines.id, update.lineId)),
    );
    if (plan.lineDeletes.length > 0) {
      statements.push(
        this.db.delete(orderLines).where(inArray(orderLines.id, plan.lineDeletes)),
      );
    }
    if (plan.cancelOrderIds.length > 0) {
      statements.push(
        this.db
          .update(orders)
          .set({ status: "cancelled", purchaseOrderId: null })
          .where(inArray(orders.id, plan.cancelOrderIds)),
      );
    }

    const quantityAfter = new Map(
      plan.lineUpdates.map((update) => [update.lineId, update.quantity]),
    );
    for (const lineId of plan.lineDeletes) quantityAfter.set(lineId, 0);
    const changes = planOrders.flatMap((order) =>
      order.lines
        .map((line) => ({
          purchaseOrderId,
          orderId: order.orderId,
          productId: line.productId,
          quantityBefore: line.quantity,
          quantityAfter: plan.cancelOrderIds.includes(order.orderId)
            ? 0
            : (quantityAfter.get(line.lineId) ?? line.quantity),
        }))
        .filter((change) => change.quantityAfter !== change.quantityBefore),
    );

    let createdSurplusOrderId: number | null = null;
    if (plan.surplusAdds.length > 0) {
      const addedIds = plan.surplusAdds.map((add) => add.productId);
      const prices = await this.db
        .select({
          id: products.id,
          sellPriceClient: products.sellPriceClient,
          buyPriceSupplier: products.buyPriceSupplier,
        })
        .from(products)
        .where(inArray(products.id, addedIds))
        .all();
      if (prices.length !== addedIds.length) throw new Error(PRODUCT_NOT_FOUND);
      const priceById = new Map(prices.map((price) => [price.id, price]));

      let surplusOrderId = planOrders.find(
        (order) => order.clientId === SURPLUS_CLIENT_ID,
      )?.orderId;
      if (surplusOrderId === undefined) {
        const [created] = await this.db
          .insert(orders)
          .values({
            clientId: SURPLUS_CLIENT_ID,
            purchaseOrderId,
            version,
            status: orderStatusFor(status),
          })
          .returning({ id: orders.id });
        surplusOrderId = created.id;
        createdSurplusOrderId = created.id;
      }

      for (const add of plan.surplusAdds) {
        changes.push({
          purchaseOrderId,
          orderId: surplusOrderId,
          productId: add.productId,
          quantityBefore: 0,
          quantityAfter: add.quantity,
        });
      }
      statements.push(
        this.db.insert(orderLines).values(
          plan.surplusAdds.map((add) => {
            const price = priceById.get(add.productId)!;
            return {
              orderId: surplusOrderId,
              productId: add.productId,
              pricePerUnit: price.sellPriceClient,
              buyPriceSupplier: price.buyPriceSupplier,
              quantity: add.quantity,
            };
          }),
        ),
      );
    }

    // Una fila por sentencia: D1 acepta como máximo 100 parámetros en cada una.
    for (const change of changes) {
      statements.push(this.db.insert(purchaseOrderChanges).values(change));
    }

    const [first, ...rest] = statements;
    if (first) {
      try {
        await this.db.batch([first, ...rest]);
      } catch (error) {
        if (createdSurplusOrderId !== null) {
          await this.db.delete(orders).where(eq(orders.id, createdSurplusOrderId));
        }
        throw error;
      }
    }

    return this.getPurchaseOrderById(purchaseOrderId);
  }

  async listPurchaseOrderChanges(purchaseOrderId: number) {
    return this.db
      .select({
        id: purchaseOrderChanges.id,
        createdAt: purchaseOrderChanges.createdAt,
        orderId: purchaseOrderChanges.orderId,
        localName: clients.localName,
        productName: products.name,
        quantityBefore: purchaseOrderChanges.quantityBefore,
        quantityAfter: purchaseOrderChanges.quantityAfter,
      })
      .from(purchaseOrderChanges)
      .innerJoin(orders, eq(purchaseOrderChanges.orderId, orders.id))
      .innerJoin(clients, eq(orders.clientId, clients.id))
      .innerJoin(products, eq(purchaseOrderChanges.productId, products.id))
      .where(eq(purchaseOrderChanges.purchaseOrderId, purchaseOrderId))
      .orderBy(desc(purchaseOrderChanges.id))
      .all();
  }

  async createPurchaseOrder(input: CreatePurchaseOrderInput, version: FlowVersion) {
    const results = await this.db
      .insert(purchaseOrders)
      .values({ version })
      .returning();
    const createdPurchaseOrder = results[0];

    if (input.orderListIds.length > 0) {
      await this.db
        .update(orders)
        .set({ purchaseOrderId: createdPurchaseOrder.id })
        .where(inArray(orders.id, input.orderListIds));
    }

    return { purchaseOrder: createdPurchaseOrder };
  }

  async deletePurchaseOrder(id: number) {
    const results = await this.db
      .delete(purchaseOrders)
      .where(eq(purchaseOrders.id, id))
      .returning();

    return results[0];
  }

  async getPurchaseOrderById(id: number): Promise<PurchaseOrderDetail | null> {
    const rows = await this.db
      .select({
        purchaseOrderId: purchaseOrders.id,
        purchaseOrderCreatedAt: purchaseOrders.createdAt,
        purchaseOrderStatus: purchaseOrders.status,
        orderId: orders.id,
        orderCreatedAt: orders.createdAt,
        localName: clients.localName,
        phone: clients.phone,
        lineId: orderLines.id,
        productId: orderLines.productId,
        pricePerUnit: orderLines.pricePerUnit,
        quantity: orderLines.quantity,
        lineTotal: orderLines.lineTotal,
        productName: products.name,
        buyPriceSupplier: orderLines.buyPriceSupplier,
        sizeMl: products.sizeMl,
        batchSize: products.batchSize,
      })
      .from(purchaseOrders)
      .leftJoin(orders, eq(orders.purchaseOrderId, purchaseOrders.id))
      .leftJoin(clients, eq(orders.clientId, clients.id))
      .leftJoin(orderLines, eq(orderLines.orderId, orders.id))
      .leftJoin(products, eq(orderLines.productId, products.id))
      .where(eq(purchaseOrders.id, id))
      .all();

    if (rows.length === 0) return null;

    const detail: PurchaseOrderDetail = {
      purchaseOrderId: rows[0].purchaseOrderId,
      createdAt: rows[0].purchaseOrderCreatedAt,
      status: rows[0].purchaseOrderStatus as any,
      orders: [],
    };

    const ordersMap = new Map<number, PurchaseOrderDetailOrder>();

    for (const row of rows) {
      if (!row.orderId || !row.orderCreatedAt) continue;

      let order = ordersMap.get(row.orderId);
      if (!order) {
        order = {
          orderId: row.orderId,
          createdAt: row.orderCreatedAt,
          localName: row.localName,
          phone: row.phone,
          lines: [],
        };
        ordersMap.set(row.orderId, order);
      }

      if (row.lineId === null || row.productId === null) continue;

      order.lines.push({
        lineId: row.lineId,
        productId: row.productId,
        productName: row.productName,
        pricePerUnit: row.pricePerUnit ?? 0,
        buyPriceSupplier: row.buyPriceSupplier ?? 0,
        quantity: row.quantity ?? 0,
        lineTotal: row.lineTotal,
        sizeMl: row.sizeMl ?? null,
        batchSize: row.batchSize ?? null,
      });
    }

    detail.orders = Array.from(ordersMap.values());
    return detail;
  }
}
