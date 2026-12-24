import { useEffect, useMemo } from "react";
import { Outlet, useLocation } from "react-router";

import { BottomNav } from "@/components/navbar/bottom-nav";
import Navbar from "@/components/navbar/navbar";
import { Toaster } from "@/components/ui/sonner";
import { UpdatePrompt } from "@/components/update-prompt";
import { formTitle } from "@/features/orders/lib/form-steps";
import { useFlowVersionStore } from "@/features/purchase-orders/state/use-flow-version";

const TAB_PATHS = ["/", "/order", "/purchase-order", "/more"];
const MORE_PATHS = ["/client", "/product", "/stats"];

type NavbarConfig = {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  backTo?: string;
  action?: React.ReactNode;
};

export default function Layout() {
  const location = useLocation();
  const isNew = useFlowVersionStore((state) => state.version) === "new";
  const isEditingOrder = /^\/order\/\d+\/edit$/.test(location.pathname);
  const isOrderForm = isNew && (location.pathname === "/order/new" || isEditingOrder);
  const isTab = isNew && TAB_PATHS.includes(location.pathname);
  const isUnderMore = isNew && MORE_PATHS.includes(location.pathname);

  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  useEffect(() => {
    const scrollToTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    scrollToTop();
    const rafId = window.requestAnimationFrame(scrollToTop);
    const timeoutId = window.setTimeout(scrollToTop, 0);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
    };
  }, [location.key]);

  const navbarConfig = useMemo<NavbarConfig>(() => {
    if (
      location.pathname.startsWith("/product/") &&
      location.pathname.endsWith("/edit")
    ) {
      return {
        title: "Editar producto",
        showBack: true,
      };
    }
    if (
      location.pathname.startsWith("/order/") &&
      location.pathname.endsWith("/edit")
    ) {
      return {
        title: "Editar pedido",
        showBack: true,
      };
    }
    if (
      location.pathname.startsWith("/order/") &&
      !location.pathname.startsWith("/order/new")
    ) {
      return {
        title: "Detalle del pedido",
        showBack: true,
      };
    }
    if (
      location.pathname.startsWith("/purchase-order/") &&
      location.pathname.endsWith("/select-product")
    ) {
      return {
        title: "Catálogo de Productos",
        showBack: true,
      };
    }
    if (
      location.pathname.startsWith("/purchase-order/") &&
      !location.pathname.startsWith("/purchase-order/new")
    ) {
      return {
        title: "Detalle orden de compra",
        showBack: true,
      };
    }
    if (location.pathname.startsWith("/purchase-order/new")) {
      return {
        title: "Orden de compra",
        showBack: true,
      };
    }
    switch (location.pathname) {
      case "/more":
        return { title: "Más" };
      case "/order":
        return {
          title: "Pedidos",
          showBack: true,
          backTo: "/",
        };
      case "/order/new":
        return {
          title: "Nuevo pedido manual",
          showBack: true,
          backTo: "/order",
        };
      case "/order/new/select-client":
        return {
          title: "Seleccionar Cliente",
          showBack: true,
          backTo: "/order/new",
        };
      case "/order/new/select-product":
        return {
          title: "Catálogo de Productos",
          showBack: true,
          backTo: "/order/new",
        };
      case "/purchase-order":
        return {
          title: "Ordenes de compra",
          showBack: true,
          backTo: "/",
        };
      case "/client/new":
        return {
          title: "Nuevo cliente",
          showBack: true,
        };
      case "/client":
        return {
          title: "Clientes",
          showBack: true,
          backTo: "/",
        };
      case "/product":
        return {
          title: "Productos",
          showBack: true,
          backTo: "/",
        };
      case "/product/new":
        return {
          title: "Nuevo producto",
          showBack: true,
        };
      case "/stats":
        return {
          title: "Estadísticas",
          showBack: true,
        };
      default:
        return {
          title: "Panel Principal",
          subtitle: "Vasvani App",
        };
    }
  }, [location.pathname]);

  return (
    <div className="min-h-screen">
      <Toaster position={isNew ? "top-center" : "bottom-center"} />
      <UpdatePrompt />
      <Navbar
        title={isOrderForm ? formTitle(location.search, isEditingOrder) : navbarConfig.title}
        subtitle={navbarConfig.subtitle}
        showBack={navbarConfig.showBack && !isTab}
        backTo={isOrderForm ? undefined : isUnderMore ? "/more" : navbarConfig.backTo}
        action={navbarConfig.action}
      />
      <main>
        <Outlet />
      </main>
      {(isTab || isUnderMore) && <BottomNav />}
    </div>
  );
}
