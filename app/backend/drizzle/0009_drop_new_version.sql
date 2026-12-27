-- La versión nueva pasa a ser solo un cambio de interfaz: comparte pedidos y
-- órdenes de compra con la antigua. Se borran la separación por versión y el
-- historial de ajustes de productos, que eran solo de ese flujo.
DROP TABLE "purchase_order_changes";
--> statement-breakpoint
ALTER TABLE "orders" DROP COLUMN "version";
--> statement-breakpoint
ALTER TABLE "purchase_orders" DROP COLUMN "version";
