// Los 9 dígitos de un celular chileno, escrito con o sin +56 y espacios. null si no es un celular
// (hay clientes cuyo "teléfono" es un identificador de WhatsApp).
export const mobileDigits = (phone: string | null) =>
  phone?.replace(/[\s+-]/g, "").match(/^(?:56)?(9\d{8})$/)?.[1] ?? null;

export const formatPhone = (phone: string) => {
  const digits = mobileDigits(phone);
  return digits ? `+56 9 ${digits.slice(1, 5)} ${digits.slice(5)}` : phone;
};
