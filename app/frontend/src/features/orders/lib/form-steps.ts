// El paso va en la URL (?paso=): así el botón atrás del teléfono vuelve al paso
// anterior y no saca del pedido. Sin `paso`, un pedido nuevo parte por el cliente
// y uno existente por la revisión.
export const STEP_PARAM = "paso";

export type FormStep = "cliente" | "productos" | "revisar";

const isStep = (value: string | null): value is FormStep =>
  value === "cliente" || value === "productos" || value === "revisar";

export const formStep = (search: string, isEditing: boolean): FormStep => {
  const step = new URLSearchParams(search).get(STEP_PARAM);
  // El cliente de un pedido ya creado no se cambia.
  if (isEditing) return step === "productos" ? "productos" : "revisar";
  return isStep(step) ? step : "cliente";
};

const NEW_TITLES: Record<FormStep, string> = {
  cliente: "1. Elige el cliente",
  productos: "2. Agrega productos",
  revisar: "3. Revisa y guarda",
};

const EDIT_TITLES: Record<Exclude<FormStep, "cliente">, string> = {
  productos: "Agrega productos",
  revisar: "Editar pedido",
};

export const formTitle = (search: string, isEditing: boolean) =>
{
  const step = formStep(search, isEditing);
  return isEditing && step !== "cliente" ? EDIT_TITLES[step] : NEW_TITLES[step];
};
