import { useQuery } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router";

import { ListRow } from "@/components/list-row";
import { PageStatus } from "@/components/page-status";
import { SearchInput } from "@/components/search-input";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { matchesSearch } from "@/utils/search";

type Props = {
  header: ReactNode;
  onSelect: (client: { id: number; name: string }) => void;
};

export function ClientStep({ header, onSelect }: Props) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const { data, error, refetch } = useQuery({ queryKey: queryKeys.clients, queryFn: queryFns.clients });

  if (!data) {
    return <PageStatus errorMessage={error && "No se pudieron cargar los clientes"} onRetry={refetch} />;
  }
  const clients = data.clients.filter((client) => matchesSearch(search, client.localName));

  return (
    <>
      <div className="shrink-0 border-b border-border/40 px-4 py-3">
        <SearchInput value={search} placeholder="Buscar cliente" onChange={setSearch} />
      </div>
      <div className="min-h-0 flex-1 divide-y divide-border/40 overflow-y-auto overscroll-contain">
        {header}
        {clients.map((client) => (
          <ListRow
            key={client.id}
            title={client.localName}
            detail={client.phone ?? "Sin teléfono"}
            onClick={() => onSelect({ id: Number(client.id), name: client.localName })}
          />
        ))}
        <ListRow
          title="Crear cliente nuevo"
          detail={clients.length === 0 ? `No hay ningún cliente "${search}"` : "Si no está en la lista"}
          leading={<UserPlus className="size-6 shrink-0 text-primary" />}
          onClick={() => navigate("/client/new", { state: { goBack: true } })}
        />
      </div>
    </>
  );
}
