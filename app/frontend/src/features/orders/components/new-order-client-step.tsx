import { useState } from "react";

import { SearchField } from "@/components/search-field/search-field";
import type { Client } from "@/features/client/api/client.schema";
import { ClientList } from "@/features/client/components/client-list";
import { matchesSearch } from "@/utils/search";

type Props = {
  clients: Client[];
  recentClients: Client[];
  onSelect: (client: Client) => void;
};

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
