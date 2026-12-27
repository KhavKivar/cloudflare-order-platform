import { Loader2 } from "lucide-react";

import { BottomBar } from "@/components/bottom-bar";
import { Button } from "@/components/ui/button";
import { useOfflineStatus } from "@/hooks/use-offline";

// Botón de guardar siempre a la vista; va dentro del <form>.
export function SaveBar({ label, isSaving }: { label: string; isSaving: boolean }) {
  const { isOffline } = useOfflineStatus();
  return (
    <BottomBar>
      <Button
        type="submit"
        disabled={isOffline || isSaving}
        className="h-14 w-full rounded-2xl text-base font-bold"
      >
        {isSaving ? <Loader2 className="size-5 animate-spin" /> : isOffline ? "Sin conexión" : label}
      </Button>
    </BottomBar>
  );
}
