export const PERIODS = [
  { value: "this_month", label: "Este mes" },
  { value: "last_month", label: "Anterior" },
  { value: "3_months", label: "3 meses" },
  { value: "all", label: "Todo" },
] as const;

export type Period = (typeof PERIODS)[number]["value"];

// `end` no entra en el rango.
export type Range = { start: Date; end: Date };

const monthStart = (now: Date, monthsAgo: number) =>
  new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);

export const monthName = (date: Date) => date.toLocaleDateString("es-CL", { month: "long" });

export const rangeOf = (period: Period, now: Date, firstOrder: Date): Range => {
  const nextMonth = monthStart(now, -1);
  switch (period) {
    case "this_month":
      return { start: monthStart(now, 0), end: nextMonth };
    case "last_month":
      return { start: monthStart(now, 1), end: monthStart(now, 0) };
    case "3_months":
      return { start: monthStart(now, 2), end: nextMonth };
    case "all":
      return { start: new Date(firstOrder.getFullYear(), firstOrder.getMonth(), 1), end: nextMonth };
  }
};

// Un mes a medias se compara con el otro mes hasta el mismo día, no con el mes completo.
const sameDayEnd = (now: Date, monthsAgo: number) => {
  const limit = monthStart(now, monthsAgo - 1);
  const sameDay = new Date(now.getFullYear(), now.getMonth() - monthsAgo, now.getDate() + 1);
  return sameDay < limit ? sameDay : limit;
};

export const previousRangeOf = (period: Period, now: Date): (Range & { label: string }) | null => {
  switch (period) {
    case "this_month": {
      const start = monthStart(now, 1);
      return { start, end: sameDayEnd(now, 1), label: `a esta altura de ${monthName(start)}` };
    }
    case "last_month": {
      const start = monthStart(now, 2);
      return { start, end: monthStart(now, 1), label: `en ${monthName(start)}` };
    }
    case "3_months":
      return { start: monthStart(now, 5), end: sameDayEnd(now, 3), label: "en los 3 meses anteriores" };
    case "all":
      return null;
  }
};
