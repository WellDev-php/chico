import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useMatrizes } from "../hooks/useReproducao";
import { situacaoDaMatriz } from "../situacao";
import { Spinner } from "@/shared/components/Spinner";
import { ErrorState } from "@/shared/components/ErrorState";
import { EmptyState } from "@/shared/components/EmptyState";
import { Brinco } from "@/shared/components/Brinco";
import { PlantelAbas } from "@/shared/components/PlantelAbas";
import { useOpenCreate } from "@/shared/layouts/AppLayout";

export function MatrizesPage() {
  const { data: matrizes, isPending, isError, error, refetch } = useMatrizes();
  const { openCreate } = useOpenCreate();

  return (
    <div className="pb-28">
      <PlantelAbas />
      {isPending ? (
        <Spinner label="Carregando matrizes…" />
      ) : isError ? (
        <ErrorState error={error} retry={refetch} />
      ) : !matrizes.length ? (
        <EmptyState
          titulo="Nenhuma matriz cadastrada"
          descricao="Cadastre as matrizes pelo brinco para acompanhar cobertura, gestação e partos."
          actionLabel="Cadastrar matriz"
          onCreate={openCreate}
        />
      ) : (
        <>
          <p className="px-4 pb-1 pt-4 text-sm text-stone-500">
            {matrizes.length} matrizes,{" "}
            {matrizes.filter((m) => m.gestacao?.status === "confirmada").length} gestantes
          </p>
          <ul className="divide-y divide-stone-200 border-y border-stone-200 bg-white">
            {matrizes.map((m) => {
              const s = situacaoDaMatriz(m);
              return (
                <li key={m._id}>
                  <Link
                    to={`/app/matrizes/${m._id}`}
                    className="flex items-center gap-3.5 px-4 py-3 active:bg-stone-100"
                  >
                    <Brinco codigo={m.identificacao} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-stone-900">{s.titulo}</p>
                      <p
                        className={`text-sm ${s.alerta ? "font-semibold text-celeiro" : "text-stone-500"}`}
                      >
                        {s.detalhe}
                      </p>
                    </div>
                    <span className="text-sm capitalize text-stone-500">{m.categoria}</span>
                    <ChevronRight size={18} className="shrink-0 text-stone-300" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
