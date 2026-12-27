import { Check } from "lucide-react";
import { Outlet, useLocation, useNavigate } from "react-router";

import { cn } from "@/lib/utils";

const STEP_CLASS = "flex h-11 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-bold";

export default function PurchaseOrderNewLayout() {
  const navigate = useNavigate();
  const isSummary = useLocation().pathname.endsWith("/summary");

  return (
    <div className="mx-auto max-w-2xl px-4 pt-4 pb-24">
      <nav className="flex gap-1 rounded-2xl bg-muted p-1">
        <button
          type="button"
          disabled={!isSummary}
          onClick={() => navigate("/purchase-order/new/select")}
          className={cn(
            STEP_CLASS,
            "touch-manipulation",
            isSummary ? "text-emerald-700 dark:text-emerald-400" : "bg-card shadow-sm",
          )}
        >
          {isSummary ? <Check className="size-4" /> : "1."} Selección
        </button>
        <span
          className={cn(STEP_CLASS, isSummary ? "bg-card shadow-sm" : "text-muted-foreground")}
        >
          2. Resumen
        </span>
      </nav>
      <Outlet />
    </div>
  );
}
