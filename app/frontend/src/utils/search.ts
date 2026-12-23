// Ignora mayúsculas, tildes y la ñ ("pina" encuentra "Piña") y exige que cada palabra
// de la búsqueda aparezca en algún campo, en cualquier orden ("juan pena" encuentra "Peña Juan").
export const normalizeText = (text: string) =>
  text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export const matchesSearch = (query: string, ...fields: (string | null | undefined)[]) => {
  const haystack = normalizeText(fields.filter(Boolean).join(" "));
  return normalizeText(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
};
