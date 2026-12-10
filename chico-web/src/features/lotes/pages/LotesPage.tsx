import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useLotes } from "../hooks/useLotes";
import { Spinner } from "@/shared/components/Spinner";
import { ErrorState } from "@/shared/components/ErrorState";
import { EmptyState } from "@/shared/components/EmptyState";
import { Brinco } from "@/shared/components/Brinco";
import { useOpenCreate } from "@/shared/layouts/AppLayout";
import { PlantelAbas } from "@/shared/components/PlantelAbas";
import { COR_FASE, ROTULO_FASE } from "@/shared/lib/rotulos";

export function LotesPage() {
  const { data: lotes, isPending, isError, error, refetch } = useLotes();
  const { openCreate } = useOpenCreate();

  if (isPending) return <Spinner label="Carregando lotes…" />;
  if (isError) return <ErrorState error={error} retry={refetch} />;

  if (!lotes.length)
    return (
      <>
        <PlantelAbas />
        <EmptyState
          titulo="Nenhum lote ativo"
          descricao="Cadastre o primeiro lote para acompanhar efetivo, pesagens e vacinas."
          actionLabel="Criar lote"
          onCreate={openCreate}
        />
      </>
    );

  const totalAnimais = lotes.reduce((s, l) => s + (l.quantidadeAtual ?? 0), 0);

  return (
    <div className="pb-28">
      <PlantelAbas />
      <p className="px-4 pb-1 pt-4 text-sm text-stone-500">
        {lotes.length} lotes ativos, {totalAnimais} animais no plantel
      </p>
      <ul className="divide-y divide-stone-200 border-y border-stone-200 bg-white">
        {lotes.map((l) => (
          <li key={l._id}>
            <Link
              to={`/app/lotes/${l._id}`}
              className="flex w-full items-center gap-3.5 px-4 py-3 text-left active:bg-stone-100"
            >
              <Brinco codigo={l.codigo} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-stone-600">
                  <span
                    aria-hidden
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: COR_FASE[l.fase] }}
                  />
                  {ROTULO_FASE[l.fase]}
                </p>
                <p className="mt-0.5 line-clamp-2 leading-snug text-stone-900">{l.nome}</p>
              </div>
              {l.quantidadeAtual !== undefined && (
                <p className="text-right leading-none">
                  <span className="font-condensed text-3xl font-bold tabular-nums text-stone-900">
                    {l.quantidadeAtual}
                  </span>
                  <span className="block text-xs text-stone-500">animais</span>
                </p>
              )}
              <ChevronRight size={18} className="shrink-0 text-stone-300" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
