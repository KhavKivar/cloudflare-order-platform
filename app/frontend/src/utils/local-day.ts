const pad = (n: number) => String(n).padStart(2, "0");

// Día calendario en la hora local del dispositivo (Chile), como "2026-12-24".
export const localDayKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const dayLabel = (date: Date, now: Date) => {
  const key = localDayKey(date);
  if (key === localDayKey(now)) return "Hoy";
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (key === localDayKey(yesterday)) return "Ayer";
  const label = date.toLocaleDateString("es-CL", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
};
