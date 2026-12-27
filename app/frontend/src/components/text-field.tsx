import { type ComponentProps, useId } from "react";

import { cn } from "@/lib/utils";

type Props = Omit<ComponentProps<"input">, "id" | "className"> & {
  label: string;
  // Texto fijo antes de lo que se escribe, como "$" o "+56".
  leading?: string;
  error?: string;
};

export function TextField({ label, leading, error, ...props }: Props) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-bold text-muted-foreground">
        {label}
      </label>
      <div
        className={cn(
          "flex h-14 items-center rounded-2xl border bg-card px-4 focus-within:border-primary",
          error ? "border-destructive" : "border-border/60",
        )}
      >
        {leading && <span className="pr-2 text-base text-muted-foreground">{leading}</span>}
        <input
          id={id}
          autoComplete="off"
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-full w-full min-w-0 bg-transparent text-base font-semibold outline-none placeholder:font-normal placeholder:text-muted-foreground/50"
          {...props}
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 px-1 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
