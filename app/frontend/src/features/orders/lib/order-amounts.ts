type AmountLine = { quantity: number; pricePerUnit: number; buyPriceSupplier: number };

export const orderTotal = (lines: Pick<AmountLine, "quantity" | "pricePerUnit">[]) =>
  lines.reduce((sum, line) => sum + line.pricePerUnit * line.quantity, 0);

export const orderProfit = (lines: AmountLine[]) =>
  lines.reduce((sum, line) => sum + (line.pricePerUnit - line.buyPriceSupplier) * line.quantity, 0);
