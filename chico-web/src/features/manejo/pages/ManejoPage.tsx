import { Baby, Scale, Syringe, Wheat } from "lucide-react";
import { EmptyState } from "@/shared/components/EmptyState";
import { ErrorState } from "@/shared/components/ErrorState";
import { Spinner } from "@/shared/components/Spinner";
import { Brinco } from "@/shared/components/Brinco";
import { useOpenCreate } from "@/shared/layouts/AppLayout";
import { useLotes } from "@/features/lotes/hooks/useLotes";
import { useRegistrosManejo, type RegistroManejo, type TipoManejo } from "../hooks/useManejo";

const ICONE: Record<TipoManejo, typeof Scale> = {
  pesagem: Scale,
  vacina: Syringe,
  racao: Wheat,
  parto: Baby
};

function rotuloDoDia(data: string) {
  const dia = new Date(data);
  const hoje = new Date();
  const ontem = new Date(Date.now() - 86_400_000);
  if (dia.toDateString() === hoje.toDateString()) return "Hoje";
  if (dia.toDateString() === ontem.toDateString()) return "Ontem";
  const texto = dia.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function agruparPorDia(registros: RegistroManejo[]) {
  const grupos = new Map<string, RegistroManejo[]>();
  for (const r of registros) {
    const chave = rotuloDoDia(r.data);
    grupos.set(chave, [...(grupos.get(chave) ?? []), r]);
  }
  return [...grupos.entries()];
}

export function ManejoPage() {
  const { openCreate } = useOpenCreate();
  const { registros, isPending, isError, error, refetch } = useRegistrosManejo();
  const { data: lotes } = useLotes();

  if (isPending) return <Spinner label="Carregando manejos…" />;
  if (isError) return <ErrorState error={error} retry={refetch} />;

  if (!registros.length)
    return (
      <EmptyState
        titulo="Nenhum manejo registrado"
        descricao="Registre pesagens, vacinas, ração e partos conforme forem acontecendo no galpão."
        actionLabel="Registrar manejo"
        onCreate={openCreate}
      />
    );

  const codigoDoLote = new Map(lotes?.map((l) => [l._id, l.codigo]));

  return (
    <div className="space-y-5 pb-28 pt-4">
      {agruparPorDia(registros).map(([dia, itens]) => (
        <section key={dia}>
          <h2 className="px-4 pb-1.5 font-semibold text-stone-600">{dia}</h2>
          <ul className="divide-y divide-stone-200 border-y border-stone-200 bg-white">
            {itens.map((r) => {
              const Icone = ICONE[r.tipo];
              const codigo = r.loteId ? codigoDoLote.get(r.loteId) : undefined;
              return (
                <li key={`${r.tipo}-${r.id}`} className="flex items-center gap-3 px-4 py-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pasto-50 text-pasto-800">
                    <Icone size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-stone-900">{r.titulo}</p>
                    <p className="text-sm text-stone-500">{r.detalhe}</p>
                  </div>
                  {codigo && <Brinco codigo={codigo} tamanho="p" />}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
