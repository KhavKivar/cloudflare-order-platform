import { type SQL, and, eq, inArray, isNull, like, ne, or, sql } from "drizzle-orm";
import { DrizzleD1Database } from "drizzle-orm/d1";
import { clients, orderLines, orders, products } from "../../db/schema.js";
import {
  CLIENT_NOT_FOUND,
  ORDER_HAS_PURCHASE_ORDER,
  ORDER_NOT_FOUND,
  PRODUCT_NOT_FOUND,
} from "../../utils/error_enum.js";
import type { FlowVersion } from "../../utils/flow-version.js";
import { ClientService } from "../clients/clients.service.js";
import {
  CreateOrderInput,
  OrderListItem,
  UpdateOrderInput,
} from "./orders.schema.js";

function buildSupplierPriceMap(
  productIds: number[],
  productRows: { id: number; buyPriceSupplier: number }[],
) {
  const uniqueProductIds = [...new Set(productIds)];
  if (productRows.length !== uniqueProductIds.length) {
    throw new Error(PRODUCT_NOT_FOUND);
  }
  return new Map(
    productRows.map((product) => [product.id, product.buyPriceSupplier]),
  );
}

export type GetOrdersParams = {
  version: FlowVersion;
  status?: string;
  search?: string;
  searchByProduct?: boolean;
};

export class OrderService {
  private readonly clientService: ClientService;

  constructor(private readonly db: DrizzleD1Database<any>) {
    this.clientService = new ClientService(db);
  }

  // El costo se congela en la línea al crear o editar el pedido, para que
  // cambiar el precio del producto no reescriba la ganancia histórica.
  private async getSupplierPrices(productIds: number[]) {
    const uniqueProductIds = [...new Set(productIds)];
    if (uniqueProductIds.length === 0) return new Map<number, number>();
    const productRows = await this.db
      .select({
        id: products.id,
        buyPriceSupplier: products.buyPriceSupplier,
      })
      .from(products)
      .where(inArray(products.id, uniqueProductIds))
      .all();
    return buildSupplierPriceMap(uniqueProductIds, productRows);
  }

  async getOrders(params: GetOrdersParams): Promise<OrderListItem[]> {
    const conditions: (SQL | undefined)[] = [eq(orders.version, params.version)];
    if (params.status && params.status !== "all") {
      conditions.push(eq(orders.status, params.status as any));
    }
    if (params.search?.trim()) {
      const term = `%${params.search.trim()}%`;
      if (params.searchByProduct) {
        const matchingOrderIds = await this.db
          .selectDistinct({ orderId: orderLines.orderId })
          .from(orderLines)
          .innerJoin(products, eq(orderLines.productId, products.id))
          .where(like(products.name, term))
          .all();
        if (matchingOrderIds.length === 0) return [];
        conditions.push(
          inArray(
            orders.id,
            matchingOrderIds.map((r) => r.orderId),
          ),
        );
      } else {
        conditions.push(
          or(
            like(clients.localName, term),
            like(sql`CAST(${orders.id} AS TEXT)`, term),
          ),
        );
      }
    }

    const rows = await this.db
      .select({
        createdAt: orders.createdAt,
        orderId: orders.id,
        clientId: orders.clientId,
        localName: clients.localName,
        address: clients.address,
        lineId: orderLines.id,
        productId: orderLines.productId,
        pricePerUnit: orderLines.pricePerUnit,
        quantity: orderLines.quantity,
        lineTotal: orderLines.lineTotal,
        phone: clients.phone,
        productName: products.name,
        buyPriceSupplier: orderLines.buyPriceSupplier,
        purchaseOrderId: orders.purchaseOrderId,
        status: orders.status,
      })
      .from(orders)
      .innerJoin(clients, eq(orders.clientId, clients.id))
      .innerJoin(orderLines, eq(orderLines.orderId, orders.id))
      .leftJoin(products, eq(orderLines.productId, products.id))
      .where(and(...conditions))
      .all();

    const ordersMap = new Map<number, OrderListItem>();
    for (const row of rows) {
      let order = ordersMap.get(row.orderId);
      if (!order) {
        order = {
          orderId: row.orderId,
          createdAt: row.createdAt,
          clientId: row.clientId,
          localName: row.localName,
          phone: row.phone,
          address: row.address,
          lines: [],
          purchaseOrderId: row.purchaseOrderId,
          status: row.status as any,
        };
        ordersMap.set(row.orderId, order);
      }
      order.lines.push({
        lineId: row.lineId,
        productId: row.productId,
        pricePerUnit: row.pricePerUnit,
        quantity: row.quantity,
        lineTotal: row.lineTotal ?? 0,
        productName: row.productName,
        buyPriceSupplier: row.buyPriceSupplier ?? 0,
      });
    }
    return Array.from(ordersMap.values());
  }

  async createOrder(input: CreateOrderInput, version: FlowVersion) {
    const client = await this.clientService.getClientById(input.clientId);
    if (!client) throw new Error(CLIENT_NOT_FOUND);

    const supplierPrices = await this.getSupplierPrices(
      input.items.map((item) => item.productId),
    );

    try {
      const orderResults = await this.db
        .insert(orders)
        .values({ clientId: input.clientId, version })
        .returning();

      const createdOrder = orderResults[0];

      const itemsToInsert = input.items.map((item) => ({
        orderId: createdOrder.id,
        productId: item.productId,
        pricePerUnit: item.pricePerUnit,
        buyPriceSupplier: supplierPrices.get(item.productId)!,
        quantity: item.quantity,
      }));

      const createdLines = await this.db
        .insert(orderLines)
        .values(itemsToInsert)
        .returning();

      return {
        ...createdOrder,
        orderLines: createdLines,
      };
    } catch (error) {
      console.error("Error creating order:", error);
      throw error;
    }
  }

  async getOrderById(id: number): Promise<OrderListItem | null> {
    const rows = await this.db
      .select({
        createdAt: orders.createdAt,
        orderId: orders.id,
        clientId: orders.clientId,
        localName: clients.localName,
        address: clients.address,
        lineId: orderLines.id,
        productId: orderLines.productId,
        pricePerUnit: orderLines.pricePerUnit,
        quantity: orderLines.quantity,
        lineTotal: orderLines.lineTotal,
        phone: clients.phone,
        productName: products.name,
        buyPriceSupplier: orderLines.buyPriceSupplier,
        purchaseOrderId: orders.purchaseOrderId,
        status: orders.status,
      })
      .from(orders)
      .innerJoin(clients, eq(orders.clientId, clients.id))
      .innerJoin(orderLines, eq(orderLines.orderId, orders.id))
      .leftJoin(products, eq(orderLines.productId, products.id))
      .where(eq(orders.id, id))
      .all();

    if (rows.length === 0) return null;

    const order: OrderListItem = {
      orderId: rows[0].orderId,
      createdAt: rows[0].createdAt,
      clientId: rows[0].clientId,
      localName: rows[0].localName,
      phone: rows[0].phone,
      address: rows[0].address,
      lines: [],
      purchaseOrderId: rows[0].purchaseOrderId,
      status: rows[0].status as any,
    };

    for (const row of rows) {
      order.lines.push({
        lineId: row.lineId,
        productId: row.productId,
        pricePerUnit: row.pricePerUnit,
        quantity: row.quantity,
        lineTotal: row.lineTotal ?? 0,
        productName: row.productName,
        buyPriceSupplier: row.buyPriceSupplier ?? 0,
      });
    }

    return order;
  }

  async getOrdersByClientId(
    clientId: number,
    version: FlowVersion,
  ): Promise<OrderListItem[]> {
    const rows = await this.db
      .select({
        createdAt: orders.createdAt,
        orderId: orders.id,
        clientId: orders.clientId,
        localName: clients.localName,
        address: clients.address,
        lineId: orderLines.id,
        productId: orderLines.productId,
        pricePerUnit: orderLines.pricePerUnit,
        quantity: orderLines.quantity,
        lineTotal: orderLines.lineTotal,
        phone: clients.phone,
        productName: products.name,
        buyPriceSupplier: orderLines.buyPriceSupplier,
        purchaseOrderId: orders.purchaseOrderId,
        status: orders.status,
      })
      .from(orders)
      .innerJoin(clients, eq(orders.clientId, clients.id))
      .innerJoin(orderLines, eq(orderLines.orderId, orders.id))
      .leftJoin(products, eq(orderLines.productId, products.id))
      .where(and(eq(orders.clientId, clientId), eq(orders.version, version)))
      .all();

    const ordersMap = new Map<number, OrderListItem>();
    for (const row of rows) {
      let order = ordersMap.get(row.orderId);
      if (!order) {
        order = {
          orderId: row.orderId,
          createdAt: row.createdAt,
          clientId: row.clientId,
          localName: row.localName,
          phone: row.phone,
          address: row.address,
          lines: [],
          purchaseOrderId: row.purchaseOrderId,
          status: row.status as any,
        };
        ordersMap.set(row.orderId, order);
      }
      order.lines.push({
        lineId: row.lineId,
        productId: row.productId,
        pricePerUnit: row.pricePerUnit,
        quantity: row.quantity,
        lineTotal: row.lineTotal ?? 0,
        productName: row.productName,
        buyPriceSupplier: row.buyPriceSupplier ?? 0,
      });
    }
    return Array.from(ordersMap.values());
  }

  async getAvailableOrdersForPurchaseOrder(
    purchaseOrderId: number,
    version: FlowVersion,
  ): Promise<OrderListItem[]> {
    const rows = await this.db
      .select({
        createdAt: orders.createdAt,
        orderId: orders.id,
        clientId: orders.clientId,
        localName: clients.localName,
        address: clients.address,
        lineId: orderLines.id,
        productId: orderLines.productId,
        pricePerUnit: orderLines.pricePerUnit,
        quantity: orderLines.quantity,
        lineTotal: orderLines.lineTotal,
        phone: clients.phone,
        productName: products.name,
        buyPriceSupplier: orderLines.buyPriceSupplier,
        purchaseOrderId: orders.purchaseOrderId,
        status: orders.status,
      })
      .from(orders)
      .innerJoin(clients, eq(orders.clientId, clients.id))
      .innerJoin(orderLines, eq(orderLines.orderId, orders.id))
      .leftJoin(products, eq(orderLines.productId, products.id))
      .where(
        and(
          or(isNull(orders.purchaseOrderId), eq(orders.purchaseOrderId, purchaseOrderId)),
          eq(orders.version, version),
          ne(orders.status, "cancelled"),
          ne(orders.status, "paid"),
        ),
      )
      .all();

    const ordersMap = new Map<number, OrderListItem>();
    for (const row of rows) {
      let order = ordersMap.get(row.orderId);
      if (!order) {
        order = {
          orderId: row.orderId,
          createdAt: row.createdAt,
          clientId: row.clientId,
          localName: row.localName,
          phone: row.phone,
          address: row.address,
          lines: [],
          purchaseOrderId: row.purchaseOrderId,
          status: row.status as any,
        };
        ordersMap.set(row.orderId, order);
      }
      order.lines.push({
        lineId: row.lineId,
        productId: row.productId,
        pricePerUnit: row.pricePerUnit,
        quantity: row.quantity,
        lineTotal: row.lineTotal ?? 0,
        productName: row.productName,
        buyPriceSupplier: row.buyPriceSupplier ?? 0,
      });
    }
    return Array.from(ordersMap.values());
  }

  async updateOrder(id: number, input: UpdateOrderInput) {
    try {
      const supplierPrices = await this.getSupplierPrices(
        input.items.map((item) => item.productId),
      );

      const orderResults = await this.db
        .update(orders)
        .set({ clientId: input.clientId })
        .where(eq(orders.id, id))
        .returning();

      if (orderResults.length === 0) {
        throw new Error(ORDER_NOT_FOUND);
      }

      const updatedOrder = orderResults[0];

      // Replace lines: delete and re-insert
      await this.db.delete(orderLines).where(eq(orderLines.orderId, id));

      const itemsToInsert = input.items.map((item) => ({
        orderId: updatedOrder.id,
        productId: item.productId,
        pricePerUnit: item.pricePerUnit,
        buyPriceSupplier: supplierPrices.get(item.productId)!,
        quantity: item.quantity,
      }));

      const updatedLines = await this.db
        .insert(orderLines)
        .values(itemsToInsert)
        .returning();

      return {
        ...updatedOrder,
        orderLines: updatedLines,
      };
    } catch (error) {
      console.error("Error updating order:", error);
      throw error;
    }
  }

  async deleteOrder(id: number) {
    const existing = await this.db
      .select({ purchaseOrderId: orders.purchaseOrderId })
      .from(orders)
      .where(eq(orders.id, id))
      .all();
    if (existing.length === 0) throw new Error(ORDER_NOT_FOUND);
    if (existing[0].purchaseOrderId !== null) {
      throw new Error(ORDER_HAS_PURCHASE_ORDER);
    }

    // We do these in sequence since interactive transactions are not supported well in D1
    await this.db.delete(orderLines).where(eq(orderLines.orderId, id));
    const results = await this.db
      .delete(orders)
      .where(eq(orders.id, id))
      .returning();

    if (results.length === 0) throw new Error(ORDER_NOT_FOUND);
    return results[0];
  }

  async updateStatus(id: number, status: string) {
    const results = await this.db
      .update(orders)
      .set({ status: status as any })
      .where(eq(orders.id, id))
      .returning();

    if (results.length === 0) throw new Error(ORDER_NOT_FOUND);
    return results[0];
  }
}
