import { useNavigate } from "react-router";
import { toast } from "sonner";

import { useFlowVersionStore } from "@/features/purchase-orders/state/use-flow-version";

const VERSION_NAMES = { old: "versión antigua", new: "versión nueva" };

// Las dos versiones usan los mismos datos: solo cambia la interfaz.
export function VersionSwitcher() {
  const navigate = useNavigate();
  const { version, setVersion } = useFlowVersionStore();
  const next = version === "new" ? "old" : "new";

  const handleSwitch = () => {
    navigate("/", { replace: true });
    setVersion(next);
    toast.success(`Ahora usas la ${VERSION_NAMES[next]}`);
  };

  return (
    <button
      type="button"
      onClick={handleSwitch}
      className="mx-auto mt-6 flex h-11 items-center px-4 text-xs text-muted-foreground/60 touch-manipulation"
    >
      Usando la {VERSION_NAMES[version]} · cambiar a la {VERSION_NAMES[next]}
    </button>
  );
}
