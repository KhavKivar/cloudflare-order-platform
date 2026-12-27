import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import { FloatingAction } from "@/components/floating-action";
import { SearchField } from "@/components/search-field/search-field";
import { Skeleton } from "@/components/ui/skeleton";
import type { Client } from "@/features/client/api/client.schema";
import { ClientList } from "@/features/client/components/client-list";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { matchesSearch } from "@/utils/search";

export default function ClientListPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") ?? "");

  const { data, isPending, error } = useQuery({
    queryKey: queryKeys.clients,
    queryFn: queryFns.clients,
  });
  const matches = (data?.clients ?? []).filter((c) =>
    matchesSearch(search, c.localName, c.phone, c.address),
  );

  const openClient = (client: Client) => {
    // La búsqueda queda en la URL para encontrarla igual al volver.
    setParams(search ? { q: search } : {}, { replace: true });
    navigate(`/client/${client.id}/edit`);
  };

  return (
    <div>
      <div className="sticky top-16 z-30 border-b border-border/40 bg-background/95 px-4 py-3 backdrop-blur-xl">
        <div className="mx-auto max-w-2xl">
          <SearchField value={search} onChange={setSearch} placeholder="Nombre, dirección o teléfono…" />
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 pb-24">
        {isPending && (
          <div className="mt-4 flex flex-col gap-2">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-2xl" />
            ))}
          </div>
        )}

        {error && !data && (
          <div className="mt-4 rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center">
            <p className="font-bold text-destructive">No se pudieron cargar los clientes</p>
            <p className="mt-1 text-sm text-destructive/70">Revisa la conexión e intenta de nuevo.</p>
          </div>
        )}

        {data && matches.length === 0 && (
          <p className="mt-10 text-center text-muted-foreground">
            {search ? `Nada coincide con "${search}"` : "Todavía no hay clientes"}
          </p>
        )}

        <ClientList
          title={matches.length === 1 ? "1 cliente" : `${matches.length} clientes`}
          clients={matches}
          showPhone
          onSelect={openClient}
        />
      </div>

      <FloatingAction label="Nuevo cliente" onClick={() => navigate("/client/new")} />
    </div>
  );
}
