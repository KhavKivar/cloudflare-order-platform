import { CircleAlert } from "lucide-react";
import { useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";

import { Button } from "@/components/ui/button";

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;
const ACTIVATION_TIMEOUT_MS = 4000;

// updateServiceWorker() de la librería no hace nada si ya no hay un worker en
// espera, y a veces no recarga aunque se active. Aquí siempre se termina recargando.
const applyUpdate = async () => {
  const reload = () => window.location.reload();
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration?.waiting) {
    reload();
    return;
  }

  navigator.serviceWorker.addEventListener("controllerchange", reload, { once: true });
  registration.waiting.postMessage({ type: "SKIP_WAITING" });
  setTimeout(async () => {
    // Sin el worker antiguo, la recarga baja la versión nueva desde la red.
    if (navigator.onLine) await registration.unregister();
    reload();
  }, ACTIVATION_TIMEOUT_MS);
};

export function UpdatePrompt() {
  const [isUpdating, setIsUpdating] = useState(false);
  const {
    needRefresh: [needRefresh, setNeedRefresh],
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration) {
        setInterval(() => registration.update(), UPDATE_CHECK_INTERVAL_MS);
      }
    },
  });

  if (!needRefresh) return null;

  const handleUpdate = () => {
    setIsUpdating(true);
    applyUpdate().catch(() => window.location.reload());
  };

  return (
    <div
      role="alert"
      className="pointer-events-auto fixed bottom-4 left-4 right-4 z-[9998] mx-auto max-w-sm rounded-2xl border bg-card p-4 shadow-lg"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
          <CircleAlert className="h-5 w-5 text-primary" />
        </div>
        <p className="text-sm font-medium text-foreground">Hay una nueva versión disponible</p>
        <div className="flex w-full gap-2">
          <Button onClick={handleUpdate} disabled={isUpdating} size="action" className="flex-1">
            {isUpdating ? "Actualizando..." : "Actualizar"}
          </Button>
          <Button
            onClick={() => setNeedRefresh(false)}
            disabled={isUpdating}
            variant="outline"
            size="action"
            className="flex-1"
          >
            Cerrar
          </Button>
        </div>
      </div>
    </div>
  );
}
