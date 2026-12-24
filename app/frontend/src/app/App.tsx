import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider, type Persister } from "@tanstack/react-query-persist-client";
import { Navigate, Route, Routes } from "react-router";
import ClientCreatePage from "./client/new/page";
import ClientListPage from "./client/page";
import Home from "./home/page";
import HomeNewPage from "./home-new/page";
import Layout from "./layout";
import MorePage from "./more/page";

import OrderEditPage from "./order/edit/page";
import OrderCreatePage from "./order/new/page";
import SelectClientPage from "./order/new/select-client/page";
import SelectProductPage from "./order/new/select-product/page";
import OrderDetailNewPage from "./order/detail-new/page";
import OrderFormNewPage from "./order/form-new/page";
import OrderListNewPage from "./order/list-new/page";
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
import PurchaseOrderListNewPage from "./purchase-order/list-new/page";
import PurchaseOrderSelectNewPage from "./purchase-order/select-new/page";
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
  const isNew = useFlowVersionStore((state) => state.version) === "new";
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister }}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<AuthGuard />}>
          <Route element={<Layout />}>
            <Route path="/" element={isNew ? <HomeNewPage /> : <Home />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="/order" element={isNew ? <OrderListNewPage /> : <OrderListPage />} />
            <Route path="/order/new" element={isNew ? <OrderFormNewPage /> : <OrderCreatePage />} />
            <Route path="/order/new/select-client" element={<SelectClientPage />} />
            <Route path="/order/new/select-product" element={<SelectProductPage />} />
            <Route path="/order/:id/edit" element={isNew ? <OrderFormNewPage key="edit" /> : <OrderEditPage />} />
            {isNew && <Route path="/order/:id" element={<OrderDetailNewPage />} />}
            {isNew && <Route path="/more" element={<MorePage />} />}
            <Route path="/order/:id/edit/select-product" element={<SelectProductPage />} />

            <Route path="/client" element={<ClientListPage />} />
            <Route path="/client/new" element={<ClientCreatePage />} />
            <Route path="/product" element={<ProductListPage />} />
            <Route path="/product/new" element={<ProductCreatePage />} />
            <Route path="/product/:id/edit" element={<ProductEditPage />} />
            <Route path="/purchase-order" element={isNew ? <PurchaseOrderListNewPage /> : <PurchaseOrderListPage />} />
            <Route
              path="/purchase-order/:id"
              element={
                isNew ? <PurchaseOrderDetailNewPage /> : <PurchaseOrderDetailPage />
              }
            />
            <Route
              path="/purchase-order/:id/select-product"
              element={<PurchaseOrderSelectProductPage />}
            />
            <Route
              path="/purchase-order/new"
              element={isNew ? <PurchaseOrderSelectNewPage /> : <PurchaseOrderNewLayout />}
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
