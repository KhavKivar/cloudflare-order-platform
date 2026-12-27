import { ChevronRight } from "lucide-react";

import type { Client } from "@/features/client/api/client.schema";
import { formatPhone } from "@/features/client/lib/client-phone";

type Props = {
  title?: string;
  clients: Client[];
  showPhone?: boolean;
  onSelect: (client: Client) => void;
};

const initials = (name: string) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

export function ClientList({ title, clients, showPhone, onSelect }: Props) {
  if (clients.length === 0) return null;
  return (
    <section className="mt-4">
      {title && <h3 className="mb-2 px-1 text-sm font-bold text-muted-foreground">{title}</h3>}
      <div className="divide-y divide-border/40 overflow-hidden rounded-2xl border border-border/60 bg-card">
        {clients.map((client) => (
          <button
            key={client.id}
            type="button"
            onClick={() => onSelect(client)}
            className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left active:bg-muted/60 touch-manipulation"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-black text-primary">
              {initials(client.localName)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block break-words font-semibold leading-snug">{client.localName}</span>
              {client.address && (
                <span className="block truncate text-sm text-muted-foreground">{client.address}</span>
              )}
              {showPhone && client.phone && (
                <span className="block truncate text-sm text-muted-foreground tabular-nums">
                  {formatPhone(client.phone)}
                </span>
              )}
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground/40" />
          </button>
        ))}
      </div>
    </section>
  );
}
