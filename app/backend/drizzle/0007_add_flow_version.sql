-- La versión nueva del flujo de compras tiene sus propios pedidos y órdenes de
-- compra; clientes y productos se comparten. Todo lo existente queda en 'old'.
ALTER TABLE "orders" ADD "version" text DEFAULT 'old' NOT NULL CHECK ("version" IN ('old', 'new'));
--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD "version" text DEFAULT 'old' NOT NULL CHECK ("version" IN ('old', 'new'));
