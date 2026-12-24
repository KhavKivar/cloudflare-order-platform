import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider, type Persister } from "@tanstack/react-query-persist-client";
import { Navigate, Route, Routes } from "react-router";
import ClientCreatePage from "./client/new/page";
import ClientListPage from "./client/page";
import Home from "./home/page";
import Layout from "./layout";

import OrderEditPage from "./order/edit/page";
import EditSelectProductPage from "./order/edit/select-product/page";
import OrderCreatePage from "./order/new/page";
import SelectClientPage from "./order/new/select-client/page";
import SelectProductPage from "./order/new/select-product/page";
import OrderListPage from "./order/page";
import ProductListPage from "./product/page";
import ProductCreatePage from "./product/new/page";
import ProductEditPage from "./product/edit/page";
import PurchaseOrderSelectProductPage from "./purchase-order/select-product/page";
import PurchaseOrderDetailNewPage from "./purchase-order/detail-new/page";
import { useFlowVersionStore } from "@/features/purchase-orders/state/use-flow-version";
import PurchaseOrderDetailPage from "./purchase-order/detail/page";
import PurchaseOrderNewLayout from "./purchase-order/new/page";
import PurchaseOrderSelectPage from "./purchase-order/new/select/page";
import PurchaseOrderSummaryPage from "./purchase-order/new/summary/page";
import PurchaseOrderListPage from "./purchase-order/page";
import StatsPage from "./stats/page";
import LoginPage from "./login/page";
import { AuthGuard } from "../features/auth/components/AuthGuard";

const QUERY_CACHE_KEY = "tanstack-query-cache";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 20 * 1000,
      gcTime: 24 * 60 * 60 * 1000,
      networkMode: "offlineFirst",
      refetchOnMount: true,
      refetchInterval: 60 * 1000,
    },
  },
});

// La caché de consultas se guarda en localStorage para que la app abra sin conexión.
const persister: Persister = {
  persistClient: async (client) => {
    localStorage.setItem(QUERY_CACHE_KEY, JSON.stringify(client));
  },
  restoreClient: async () => {
    const cached = localStorage.getItem(QUERY_CACHE_KEY);
    return cached ? JSON.parse(cached) : undefined;
  },
  removeClient: async () => {
    localStorage.removeItem(QUERY_CACHE_KEY);
  },
};

function App() {
  const flowVersion = useFlowVersionStore((state) => state.version);
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister }}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<AuthGuard />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="/order" element={<OrderListPage />} />
            <Route path="/order/new" element={<OrderCreatePage />} />
            <Route path="/order/new/select-client" element={<SelectClientPage />} />
            <Route path="/order/new/select-product" element={<SelectProductPage />} />
            <Route path="/order/:id/edit" element={<OrderEditPage />} />
            <Route path="/order/:id/edit/select-product" element={<EditSelectProductPage />} />

            <Route path="/client" element={<ClientListPage />} />
            <Route path="/client/new" element={<ClientCreatePage />} />
            <Route path="/product" element={<ProductListPage />} />
            <Route path="/product/new" element={<ProductCreatePage />} />
            <Route path="/product/:id/edit" element={<ProductEditPage />} />
            <Route path="/purchase-order" element={<PurchaseOrderListPage />} />
            <Route
              path="/purchase-order/:id"
              element={
                flowVersion === "new" ? <PurchaseOrderDetailNewPage /> : <PurchaseOrderDetailPage />
              }
            />
            <Route
              path="/purchase-order/:id/select-product"
              element={<PurchaseOrderSelectProductPage />}
            />
            <Route
              path="/purchase-order/new"
              element={<PurchaseOrderNewLayout />}
            >
              <Route index element={<Navigate to="select" replace />} />
              <Route path="select" element={<PurchaseOrderSelectPage />} />
              <Route path="summary" element={<PurchaseOrderSummaryPage />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </PersistQueryClientProvider>
  );
}

export default App;
