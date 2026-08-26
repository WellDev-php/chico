import { useBaias } from "../hooks/useBaias";
import { Spinner } from "@/shared/components/Spinner";
import { ErrorState } from "@/shared/components/ErrorState";
import { EmptyState } from "@/shared/components/EmptyState";
import { useOpenCreate } from "@/shared/layouts/AppLayout";
import type { Baia } from "@/types/api";

function corDaBaia(b: Baia) {
  if (b.status === "em_limpeza" || b.status === "em_manutencao" || b.status === "interditada")
    return "border-stone-300 bg-stone-100 text-stone-500";
  if (b.quantidadeAtual === 0) return "border-dashed border-stone-300 bg-white text-stone-400";
  if (b.quantidadeAtual >= b.capacidadeMaxima) return "border-amber-300 bg-amber-50 text-amber-900";
  return "border-emerald-200 bg-emerald-50 text-emerald-900";
}

export function BaiasPage() {
  const { data: baias, isPending, isError, error, refetch } = useBaias();
  const { openCreate } = useOpenCreate();

  if (isPending) return <Spinner label="Carregando baias…" />;
  if (isError) return <ErrorState error={error} retry={refetch} />;

  if (!baias.length)
    return (
      <EmptyState
        message="Nenhuma baia cadastrada ainda."
        actionLabel="Criar baia"
        onCreate={openCreate}
      />
    );

  return (
    <div className="grid grid-cols-3 gap-2.5 p-4 pb-28">
      {baias.map((b) => (
        <button
          key={b._id}
          className={`min-h-22 rounded-2xl border-2 p-3 text-left transition active:scale-95 ${corDaBaia(b)}`}
        >
          <p className="text-base font-extrabold">{b.codigo}</p>
          <p className="text-xs capitalize opacity-70">{b.finalidade}</p>
          <p className="mt-1 text-sm font-bold tabular-nums">
            {b.quantidadeAtual}/{b.capacidadeMaxima}
          </p>
        </button>
      ))}
    </div>
  );
}
