import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { ListRow } from "@/components/list-row";
import { PageStatus } from "@/components/page-status";
import { SearchInput } from "@/components/search-input";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { matchesSearch } from "@/utils/search";

type Props = { onSelect: (client: { id: number; name: string }) => void };

export function ClientStep({ onSelect }: Props) {
  const [search, setSearch] = useState("");
  const { data, error, refetch } = useQuery({ queryKey: queryKeys.clients, queryFn: queryFns.clients });

  if (!data) {
    return <PageStatus errorMessage={error && "No se pudieron cargar los clientes"} onRetry={refetch} />;
  }
  const clients = data.clients.filter((client) => matchesSearch(search, client.localName));

  return (
    <>
      <div className="shrink-0 border-b border-border/40 px-4 py-3">
        <SearchInput value={search} placeholder="¿Para qué cliente es?" onChange={setSearch} />
      </div>
      <div className="min-h-0 flex-1 divide-y divide-border/40 overflow-y-auto overscroll-contain">
        {clients.length === 0 && (
          <p className="px-4 py-16 text-center text-muted-foreground">
            Sin resultados. Los clientes nuevos se crean en Más → Clientes.
          </p>
        )}
        {clients.map((client) => (
          <ListRow
            key={client.id}
            title={client.localName}
            detail={client.phone ?? "Sin teléfono"}
            onClick={() => onSelect({ id: Number(client.id), name: client.localName })}
          />
        ))}
      </div>
    </>
  );
}
