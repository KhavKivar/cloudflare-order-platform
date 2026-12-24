-- Reconstruida desde el esquema de producción: la original se aplicó el
-- 2026-08-23 pero nunca llegó al repo. Congela el costo del proveedor en cada
-- línea para que cambiar el precio de un producto no reescriba la ganancia
-- de pedidos antiguos.
CREATE TABLE "order_lines_new" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "order_id" INTEGER NOT NULL REFERENCES "orders"("id"),
      "product_id" INTEGER NOT NULL REFERENCES "products"("id"),
      "price_per_unit" INTEGER NOT NULL,
      "buy_price_supplier" INTEGER NOT NULL,
      "quantity" INTEGER NOT NULL,
      "line_total" INTEGER GENERATED ALWAYS AS (
          "price_per_unit" * "quantity"
      ) STORED
  );
--> statement-breakpoint
INSERT INTO "order_lines_new" ("id", "order_id", "product_id", "price_per_unit", "buy_price_supplier", "quantity")
SELECT ol."id", ol."order_id", ol."product_id", ol."price_per_unit", p."buy_price_supplier", ol."quantity"
FROM "order_lines" ol
INNER JOIN "products" p ON p."id" = ol."product_id";
--> statement-breakpoint
DROP TABLE "order_lines";
--> statement-breakpoint
ALTER TABLE "order_lines_new" RENAME TO "order_lines";
