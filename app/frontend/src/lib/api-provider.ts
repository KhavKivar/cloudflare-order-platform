import API_BASE_URL from "@/config/api";
import axios from "axios";
import { useFlowVersionStore } from "@/features/purchase-orders/state/use-flow-version";

const httpClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// D1 guarda las fechas en UTC sin zona ("2026-12-23 23:18:43") y el navegador las leería como hora
// local: se marcan como UTC al recibirlas para que los días calcen con la hora de Chile.
const UTC_TIMESTAMP = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
const markTimestampsAsUtc = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(markTimestampsAsUtc);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [
        key,
        key === "createdAt" && typeof inner === "string" && UTC_TIMESTAMP.test(inner)
          ? `${inner.replace(" ", "T")}Z`
          : markTimestampsAsUtc(inner),
      ]),
    );
  }
  return value;
};

httpClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // Cada versión tiene sus propios pedidos y órdenes de compra.
  config.params = { ...config.params, version: useFlowVersionStore.getState().version };
  return config;
});

const DEV_DELAY_MS = 3000;

httpClient.interceptors.response.use(
  (response) => {
    response.data = markTimestampsAsUtc(response.data);
    return response;
  },
);

httpClient.interceptors.response.use(
  (response) =>
    import.meta.env.DEV
      ? new Promise((resolve) => setTimeout(() => resolve(response), DEV_DELAY_MS))
      : response,
  (error) => {
    // Sin conexión se conserva la sesión: la app sigue funcionando con la caché local.
    if (error.response?.status === 401 && navigator.onLine) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

export default httpClient;
