import { Search, X } from "lucide-react";

type Props = { value: string; placeholder: string; onChange: (value: string) => void };

export function SearchInput({ value, placeholder, onChange }: Props) {
  return (
    <div className="flex h-12 items-center gap-2 rounded-xl border border-border bg-card pl-4 focus-within:border-primary">
      <Search className="size-5 shrink-0 text-muted-foreground" />
      <input
        value={value}
        enterKeyHint="search"
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground/60"
      />
      {value && (
        <button
          type="button"
          aria-label="Borrar búsqueda"
          onClick={() => onChange("")}
          className="flex size-12 shrink-0 items-center justify-center text-muted-foreground touch-manipulation"
        >
          <X className="size-5" />
        </button>
      )}
    </div>
  );
}
