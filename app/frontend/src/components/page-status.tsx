import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

type Props = { errorMessage: string | false | null; onRetry: () => void };

export function PageStatus({ errorMessage, onRetry }: Props) {
  if (!errorMessage) {
    return <Loader2 className="mx-auto my-20 size-8 animate-spin text-muted-foreground" />;
  }
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-20 text-center">
      <p className="font-bold text-muted-foreground">{errorMessage}</p>
      <Button variant="outline" onClick={onRetry} className="h-12 rounded-xl px-6">
        Reintentar
      </Button>
    </div>
  );
}
