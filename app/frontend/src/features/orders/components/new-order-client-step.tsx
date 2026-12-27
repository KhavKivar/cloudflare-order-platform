import { ChevronRight } from "lucide-react";
import { useState } from "react";

import { SearchField } from "@/components/search-field/search-field";
import type { Client } from "@/features/client/api/client.schema";
import { matchesSearch } from "@/utils/search";

type Props = {
  clients: Client[];
  recentClients: Client[];
  onSelect: (client: Client) => void;
};

const initials = (name: string) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

export function NewOrderClientStep({ clients, recentClients, onSelect }: Props) {
  const [search, setSearch] = useState("");
  const isSearching = search.trim() !== "";
  const matches = clients
    .filter((client) => matchesSearch(search, client.localName, client.name))
    .sort((a, b) => a.localName.localeCompare(b.localName, "es"));

  return (
    <div>
      <div className="sticky top-16 z-30 border-b border-border/40 bg-background/95 px-4 pt-3 pb-3 backdrop-blur-xl">
        <div className="mx-auto max-w-2xl">
          <h2 className="mb-2 px-1 text-lg font-black">¿Para quién es el pedido?</h2>
          <SearchField value={search} onChange={setSearch} placeholder="Buscar cliente…" />
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 pb-8">
        {!isSearching && recentClients.length > 0 && (
          <ClientList title="Recientes" clients={recentClients} onSelect={onSelect} />
        )}
        <ClientList title={isSearching ? undefined : "Todos"} clients={matches} onSelect={onSelect} />
        {matches.length === 0 && (
          <p className="mt-10 text-center text-muted-foreground">Nada coincide con "{search}"</p>
        )}
      </div>
    </div>
  );
}

function ClientList({
  title,
  clients,
  onSelect,
}: {
  title?: string;
  clients: Client[];
  onSelect: (client: Client) => void;
}) {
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
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground/40" />
          </button>
        ))}
      </div>
    </section>
  );
}
