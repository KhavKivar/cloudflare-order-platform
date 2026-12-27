import { Plus } from "lucide-react";

export function FloatingAction({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex h-14 items-center gap-2 rounded-full bg-primary pr-6 pl-5 text-base font-bold text-primary-foreground shadow-lg shadow-primary/30 active:scale-95 transition touch-manipulation"
    >
      <Plus className="h-5 w-5" />
      {label}
    </button>
  );
}
