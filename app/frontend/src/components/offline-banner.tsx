import { WifiOff } from "lucide-react";

import { useOfflineStatus } from "@/hooks/use-offline";

export function OfflineBanner() {
  const { isOffline } = useOfflineStatus();

  return (
    <div
      className="flex items-center justify-center gap-2 overflow-hidden bg-amber-500 text-white text-sm font-bold tracking-wide transition-[max-height,opacity] duration-300 ease-in-out"
      style={{ maxHeight: isOffline ? 40 : 0, opacity: isOffline ? 1 : 0 }}
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>Sin conexión</span>
    </div>
  );
}
