-- Historial de los ajustes de productos hechos desde una orden de compra.
CREATE TABLE "purchase_order_changes" (
    "id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "purchase_order_id" INTEGER NOT NULL REFERENCES "purchase_orders"("id") ON DELETE CASCADE,
    "order_id" INTEGER NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
    "product_id" INTEGER NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
    "quantity_before" INTEGER NOT NULL,
    "quantity_after" INTEGER NOT NULL,
    "created_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
);
