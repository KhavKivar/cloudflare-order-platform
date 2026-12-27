import { useLocation, useNavigate } from "react-router";

// Vuelve a la pantalla anterior; si se entró directo por la URL no hay anterior y va a `fallback`.
export function useGoBack(fallback: string) {
  const navigate = useNavigate();
  const { key } = useLocation();
  return () => (key === "default" ? navigate(fallback, { replace: true }) : navigate(-1));
}
