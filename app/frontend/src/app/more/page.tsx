import { BarChart3, ChevronRight, Package2, Users } from "lucide-react";
import { useNavigate } from "react-router";

import { ListCard, ListRow } from "@/components/list-row";
import { VersionSwitcher } from "@/features/purchase-orders/components/version-switcher";

const LINKS = [
  { to: "/client", label: "Clientes", detail: "Locales, direcciones y teléfonos", icon: Users },
  { to: "/product", label: "Productos", detail: "Catálogo y precios", icon: Package2 },
  { to: "/stats", label: "Estadísticas", detail: "Ganancias por día y mes", icon: BarChart3 },
];

export default function MorePage() {
  const navigate = useNavigate();
  return (
    <div className="mx-auto w-full max-w-lg px-4 pt-4">
      <ListCard>
        {LINKS.map(({ to, label, detail, icon: Icon }) => (
          <div key={to} className="relative">
            <ListRow
              title={label}
              detail={detail}
              leading={<Icon className="size-6 shrink-0 text-primary" />}
              onClick={() => navigate(to)}
            />
            <ChevronRight className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted-foreground/50" />
          </div>
        ))}
      </ListCard>
      <VersionSwitcher />
    </div>
  );
}
