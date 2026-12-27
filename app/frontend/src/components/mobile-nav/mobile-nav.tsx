import { cn } from "@/lib/utils";
import { Home, Package, Package2, ShoppingBag, Users } from "lucide-react";
import { useLocation, useNavigate } from "react-router";

const NAV_ITEMS = [
  { href: "/", icon: Home, label: "Inicio" },
  { href: "/order", icon: ShoppingBag, label: "Ventas" },
  { href: "/purchase-order", icon: Package, label: "Compras" },
  { href: "/client", icon: Users, label: "Clientes" },
  { href: "/product", icon: Package2, label: "Productos" },
];

export default function MobileNav() {
  const location = useLocation();
  const navigate = useNavigate();


  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/60 bg-background/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center justify-around px-1 h-16">
        {NAV_ITEMS.map((item) => {
          const active = location.pathname === item.href;
          return (
            <button
              type="button"
              key={item.href}
              onClick={() => navigate(item.href)}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-xl min-w-[56px] min-h-[44px] transition-all duration-200 touch-manipulation",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              {active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-primary" />
              )}
              <item.icon
                className={cn(
                  "h-5 w-5 transition-transform duration-200",
                  active && "scale-110",
                )}
              />
              <span
                className={cn(
                  "text-[10px] font-bold tracking-wide",
                  active ? "text-primary" : "text-muted-foreground/70",
                )}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
