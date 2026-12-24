import { Home, Menu, Package, ShoppingBag } from "lucide-react";
import { NavLink } from "react-router";

import { cn } from "@/lib/utils";

const TABS = [
  { to: "/", label: "Inicio", icon: Home },
  { to: "/order", label: "Pedidos", icon: ShoppingBag },
  { to: "/purchase-order", label: "Compras", icon: Package },
  { to: "/more", label: "Más", icon: Menu },
];

export function BottomNav() {
  return (
    // Se esconde al escribir: el teclado ya ocupa la mitad de la pantalla.
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] [body:has(input:focus)_&]:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-4">
        {TABS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              cn(
                "flex h-16 flex-col items-center justify-center gap-1 text-xs font-bold touch-manipulation active:bg-muted",
                isActive ? "text-primary" : "text-muted-foreground",
              )
            }
          >
            <Icon className="size-6" />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
