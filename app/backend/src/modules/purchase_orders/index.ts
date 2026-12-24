import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { Bindings, getDb } from "../../db/index.js";
import { PurchaseOrderService } from "./purchase_orders.service.js";
import {
  purchaseOrderCreateSchema,
  purchaseOrderProductsUpdateSchema,
  purchaseOrderStatusUpdateSchema,
} from "./purchase_order.schema.js";
import { PRODUCT_NOT_FOUND } from "../../utils/error_enum.js";
import { flowVersionOf } from "../../utils/flow-version.js";

const purchaseOrdersApp = new Hono<{ Bindings: Bindings }>();

purchaseOrdersApp.get("/", async (c) => {
  const db = getDb(c.env);
  const purchaseOrderService = new PurchaseOrderService(db);
  const { limit, cursor, version } = c.req.query();
  const result = await purchaseOrderService.listPurchaseOrders({
    version: flowVersionOf(version),
    limit: limit ? parseInt(limit) : undefined,
    cursor: cursor ? parseInt(cursor) : undefined,
  });
  return c.json(result);
});

purchaseOrdersApp.get("/:id", async (c) => {
  const id = parseInt(c.req.param("id"));
  const db = getDb(c.env);
  const poService = new PurchaseOrderService(db);
  const detail = await poService.getPurchaseOrderById(id);
  if (!detail) return c.json({ message: "Purchase order not found" }, 404);
  return c.json({ purchaseOrder: detail });
});

purchaseOrdersApp.post("/", zValidator("json", purchaseOrderCreateSchema), async (c) => {
  const body = c.req.valid("json");
  const db = getDb(c.env);
  const poService = new PurchaseOrderService(db);
  const result = await poService.createPurchaseOrder(
    body,
    flowVersionOf(c.req.query("version")),
  );
  return c.json(result, 201);
});

purchaseOrdersApp.patch("/:id", zValidator("json", purchaseOrderCreateSchema), async (c) => {
  const id = parseInt(c.req.param("id"));
  const body = c.req.valid("json");
  const db = getDb(c.env);
  const poService = new PurchaseOrderService(db);
  const result = await poService.updatePurchaseOrder(id, body);
  return c.json(result);
});

purchaseOrdersApp.patch("/:id/status", zValidator("json", purchaseOrderStatusUpdateSchema), async (c) => {
  const id = parseInt(c.req.param("id"));
  const body = c.req.valid("json");
  const db = getDb(c.env);
  const poService = new PurchaseOrderService(db);
  const result = await poService.updatePurchaseOrderStatus(id, body);
  if (!result) return c.json({ message: "Purchase order not found" }, 404);
  return c.json({ purchaseOrder: result });
});

purchaseOrdersApp.get("/:id/changes", async (c) => {
  const id = parseInt(c.req.param("id"));
  const db = getDb(c.env);
  const poService = new PurchaseOrderService(db);
  const changes = await poService.listPurchaseOrderChanges(id);
  return c.json({ changes });
});

purchaseOrdersApp.post("/:id/products/preview", zValidator("json", purchaseOrderProductsUpdateSchema), async (c) => {
  const id = parseInt(c.req.param("id"));
  const body = c.req.valid("json");
  const db = getDb(c.env);
  const poService = new PurchaseOrderService(db);
  const planned = await poService.planPurchaseOrderProducts(id, body);
  if (!planned) return c.json({ message: "Purchase order not found" }, 404);
  return c.json({ plan: planned.plan });
});

purchaseOrdersApp.put("/:id/products", zValidator("json", purchaseOrderProductsUpdateSchema), async (c) => {
  const id = parseInt(c.req.param("id"));
  const body = c.req.valid("json");
  const db = getDb(c.env);
  const poService = new PurchaseOrderService(db);
  try {
    const detail = await poService.updatePurchaseOrderProducts(id, body);
    if (!detail) return c.json({ message: "Purchase order not found" }, 404);
    return c.json({ purchaseOrder: detail });
  } catch (error: any) {
    if (error.message === PRODUCT_NOT_FOUND) return c.json({ message: error.message }, 404);
    throw error;
  }
});

purchaseOrdersApp.delete("/:id", async (c) => {
  const id = parseInt(c.req.param("id"));
  const db = getDb(c.env);
  const poService = new PurchaseOrderService(db);
  const result = await poService.deletePurchaseOrder(id);
  return c.json({ purchaseOrder: result });
});

export { purchaseOrdersApp as purchaseOrdersRoutes };
