import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

export function FloatingAction({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button
      onClick={onClick}
      className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 h-14 gap-2 rounded-2xl px-5 text-base font-bold shadow-lg [body:has(input:focus)_&]:hidden"
    >
      <Plus className="size-5" />
      {label}
    </Button>
  );
}
