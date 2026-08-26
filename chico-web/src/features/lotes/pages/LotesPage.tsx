import { useLotes } from "../hooks/useLotes";
import { Spinner } from "@/shared/components/Spinner";
import { ErrorState } from "@/shared/components/ErrorState";
import { EmptyState } from "@/shared/components/EmptyState";
import { useOpenCreate } from "@/shared/layouts/AppLayout";
import type { FaseProdutiva } from "@/types/api";

const FASE_COR: Record<FaseProdutiva, string> = {
  creche: "bg-sky-100 text-sky-800",
  crescimento: "bg-violet-100 text-violet-800",
  terminacao: "bg-emerald-100 text-emerald-800",
  maternidade: "bg-rose-100 text-rose-800",
  gestacao: "bg-amber-100 text-amber-800",
  reproducao: "bg-fuchsia-100 text-fuchsia-800",
  reposicao: "bg-stone-200 text-stone-700"
};

export function LotesPage() {
  const { data: lotes, isPending, isError, error, refetch } = useLotes();
  const { openCreate } = useOpenCreate();

  if (isPending) return <Spinner label="Carregando lotes…" />;
  if (isError) return <ErrorState error={error} retry={refetch} />;

  if (!lotes.length)
    return (
      <EmptyState message="Nenhum lote ativo." actionLabel="Criar lote" onCreate={openCreate} />
    );

  return (
    <div className="space-y-2.5 p-4 pb-28">
      {lotes.map((l) => (
        <button
          key={l._id}
          className="flex w-full items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 text-left active:bg-stone-100"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="font-extrabold text-stone-900">{l.codigo}</p>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold capitalize ${FASE_COR[l.fase]}`}
              >
                {l.fase}
              </span>
            </div>
            <p className="mt-0.5 truncate text-sm text-stone-500">{l.nome}</p>
          </div>
        </button>
      ))}
    </div>
  );
}
