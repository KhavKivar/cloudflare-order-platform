import { CircleAlert } from "lucide-react";
import { useRegisterSW } from "virtual:pwa-register/react";

import { Button } from "@/components/ui/button";

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration) {
        setInterval(() => registration.update(), UPDATE_CHECK_INTERVAL_MS);
      }
    },
  });

  if (!needRefresh) return null;

  return (
    <div
      role="alert"
      className="fixed bottom-4 left-4 right-4 z-[9998] mx-auto max-w-sm rounded-2xl border bg-card p-4 shadow-lg"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
          <CircleAlert className="h-5 w-5 text-primary" />
        </div>
        <p className="text-sm font-medium text-foreground">Hay una nueva versión disponible</p>
        <div className="flex w-full gap-2">
          <Button onClick={() => updateServiceWorker(true)} size="action" className="flex-1">
            Actualizar
          </Button>
          <Button
            onClick={() => setNeedRefresh(false)}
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
