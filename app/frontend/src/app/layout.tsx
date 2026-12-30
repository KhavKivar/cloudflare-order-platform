import { useEffect, useMemo } from "react";
import { Outlet, useLocation } from "react-router";

import MobileNav from "@/components/mobile-nav/mobile-nav";
import Navbar from "@/components/navbar/navbar";
import { Toaster } from "@/components/ui/sonner";
import { UpdatePrompt } from "@/components/update-prompt";

// Pantallas de la barra inferior: se llega a ellas por pestaña, no con "volver".
const TAB_PATHS = ["/", "/order", "/purchase-order", "/client", "/product"];

type NavbarConfig = {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  backTo?: string;
  action?: React.ReactNode;
};

export default function Layout() {
  const location = useLocation();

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
    if (/^\/order\/(new|\d+\/edit)\/product/.test(location.pathname)) {
      return {
        title: "Agregar producto",
        showBack: true,
      };
    }
    if (/^\/order\/\d+\/edit\/client$/.test(location.pathname)) {
      return {
        title: "Cambiar cliente",
        showBack: true,
      };
    }
    if (/^\/client\/[^/]+\/edit$/.test(location.pathname)) {
      return {
        title: "Editar cliente",
        showBack: true,
      };
    }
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
        backTo: "/order",
      };
    }
    if (
      location.pathname.startsWith("/purchase-order/") &&
      !location.pathname.startsWith("/purchase-order/new")
    ) {
      return {
        title: "Orden de compra",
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
      case "/order":
        return { title: "Ventas" };
      case "/order/new":
        return {
          title: "Nuevo pedido",
          showBack: true,
          backTo: "/order",
        };
      case "/purchase-order":
        return { title: "Compras" };
      case "/client/new":
        return {
          title: "Nuevo cliente",
          showBack: true,
        };
      case "/client":
        return { title: "Clientes" };
      case "/product":
        return { title: "Productos" };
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
          title: "Inicio",
          subtitle: "Vasvani",
        };
    }
  }, [location.pathname]);

  const isTab = TAB_PATHS.includes(location.pathname);

  return (
    <div className="min-h-screen">
      <Toaster position="top-center" />
      <UpdatePrompt />
      <Navbar
        title={navbarConfig.title}
        subtitle={navbarConfig.subtitle}
        showBack={navbarConfig.showBack}
        backTo={navbarConfig.backTo}
        action={navbarConfig.action}
      />
      <main className={isTab ? "pb-[calc(4.5rem+env(safe-area-inset-bottom))]" : "pb-18"}>
        <Outlet />
      </main>
      {isTab && <MobileNav />}
    </div>
  );
}
