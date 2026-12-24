export const CLIENT_NOT_FOUND = "CLIENT_NOT_FOUND";
export const CLIENT_EXISTS = "CLIENT_EXISTS";
export const PRODUCT_NOT_FOUND = "PRODUCT_NOT_FOUND";
export const PRODUCT_EXISTS = "PRODUCT_EXISTS";
export const ORDER_NOT_FOUND = "ORDER_NOT_FOUND";
export const ORDER_EXISTS = "ORDER_EXISTS";
export const ORDER_LINE_NOT_FOUND = "ORDER_LINE_NOT_FOUND";
export const ORDER_LINE_EXISTS = "ORDER_LINE_EXISTS";
export const ORDER_ARE_NOT_AVAILABLE = "ORDER_ARE_NOT_AVAILABLE";
export const PURCHASE_ORDER_NOT_FOUND = "PURCHASE_ORDER_NOT_FOUND";
export const PURCHASE_ORDER_EXISTS = "PURCHASE_ORDER_EXISTS";
export const PURCHASE_ORDER_LINE_NOT_FOUND = "PURCHASE_ORDER_LINE_NOT_FOUND";
export const PURCHASE_ORDER_LINE_EXISTS = "PURCHASE_ORDER_LINE_EXISTS";
export const ORDER_HAS_PURCHASE_ORDER = "ORDER_HAS_PURCHASE_ORDER";

export const errorMessage = {
  [CLIENT_NOT_FOUND]: "Client not found",
  [CLIENT_EXISTS]: "Client already exists",
  [PRODUCT_NOT_FOUND]: "Product not found",
  [PRODUCT_EXISTS]: "Product already exists",
  [ORDER_NOT_FOUND]: "Order not found",
  [ORDER_EXISTS]: "Order already exists",
  [ORDER_LINE_NOT_FOUND]: "Order line not found",
  [ORDER_LINE_EXISTS]: "Order line already exists",
  [ORDER_ARE_NOT_AVAILABLE]: "Order are not available",
  [PURCHASE_ORDER_NOT_FOUND]: "Purchase order not found",
  [PURCHASE_ORDER_EXISTS]: "Purchase order already exists",
  [PURCHASE_ORDER_LINE_NOT_FOUND]: "Purchase order line not found",
  [PURCHASE_ORDER_LINE_EXISTS]: "Purchase order line already exists",
  [ORDER_HAS_PURCHASE_ORDER]: "No se puede eliminar un pedido asociado a una orden de compra",
};
