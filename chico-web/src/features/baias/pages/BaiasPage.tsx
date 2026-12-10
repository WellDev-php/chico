import { Link } from "react-router-dom";
import { useBaias } from "../hooks/useBaias";
import { Spinner } from "@/shared/components/Spinner";
import { ErrorState } from "@/shared/components/ErrorState";
import { EmptyState } from "@/shared/components/EmptyState";
import { useOpenCreate } from "@/shared/layouts/AppLayout";
import { ROTULO_FINALIDADE, ROTULO_STATUS_BAIA } from "@/shared/lib/rotulos";
import type { Baia } from "@/types/api";

const FORA_DE_USO = ["em_limpeza", "em_manutencao", "interditada"];

// Agrupa pelo prefixo do código (A-01 → galpão A). Sem prefixo, cai em "Outras".
function agruparPorGalpao(baias: Baia[]) {
  const grupos = new Map<string, Baia[]>();
  for (const b of baias) {
    const prefixo = b.codigo.includes("-") ? b.codigo.split("-")[0] : "";
    const chave = prefixo ? `Galpão ${prefixo}` : "Outras baias";
    grupos.set(chave, [...(grupos.get(chave) ?? []), b]);
  }
  return [...grupos.entries()];
}

export function BaiasPage() {
  const { data: baias, isPending, isError, error, refetch } = useBaias();
  const { openCreate } = useOpenCreate();

  if (isPending) return <Spinner label="Carregando baias…" />;
  if (isError) return <ErrorState error={error} retry={refetch} />;

  if (!baias.length)
    return (
      <EmptyState
        titulo="Galpão vazio"
        descricao="Cadastre as baias para ver a ocupação de cada uma na planta do galpão."
        actionLabel="Criar baia"
        onCreate={openCreate}
      />
    );

  return (
    <div className="space-y-6 p-4 pb-28">
      <Legenda />
      {agruparPorGalpao(baias).map(([nome, lista]) => (
        <Galpao key={nome} nome={nome} baias={lista} />
      ))}
    </div>
  );
}

function Galpao({ nome, baias }: { nome: string; baias: Baia[] }) {
  const ocupacao = baias.reduce((s, b) => s + b.quantidadeAtual, 0);
  const capacidade = baias.reduce((s, b) => s + b.capacidadeMaxima, 0);
  // Planta clássica: uma fileira de baias de cada lado do corredor central.
  const meio = Math.ceil(baias.length / 2);
  const fileiras = [baias.slice(0, meio), baias.slice(meio)];

  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="font-condensed text-xl font-bold text-stone-900">{nome}</h2>
        <p className="text-sm tabular-nums text-stone-500">
          {ocupacao} de {capacidade} vagas ocupadas
        </p>
      </div>
      <div className="rounded-lg border-2 border-stone-400 bg-stone-100 p-1.5">
        <Fileira baias={fileiras[0]} />
        {fileiras[1].length > 0 && (
          <>
            <p className="py-1.5 text-center text-xs text-stone-500">corredor</p>
            <Fileira baias={fileiras[1]} />
          </>
        )}
      </div>
    </section>
  );
}

function Fileira({ baias }: { baias: Baia[] }) {
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {baias.map((b) => (
        <BaiaNaPlanta key={b._id} baia={b} />
      ))}
    </div>
  );
}

function BaiaNaPlanta({ baia: b }: { baia: Baia }) {
  const foraDeUso = FORA_DE_USO.includes(b.status);
  const vazia = !foraDeUso && b.quantidadeAtual === 0;
  const lotada = !foraDeUso && b.quantidadeAtual >= b.capacidadeMaxima;
  const pct = b.capacidadeMaxima ? Math.min(b.quantidadeAtual / b.capacidadeMaxima, 1) : 0;

  const fundo = foraDeUso
    ? "piso-interditado border-stone-300 text-stone-500"
    : vazia
      ? "border-dashed border-stone-300 bg-white text-stone-400"
      : lotada
        ? "border-brinco-escuro bg-white text-stone-900"
        : "border-pasto-300 bg-white text-stone-900";

  return (
    <Link
      to={`/app/baias/${b._id}`}
      className={`relative block min-h-24 overflow-hidden rounded-md border-2 p-2 text-left active:scale-95 ${fundo}`}
      aria-label={`Baia ${b.codigo}, ${ROTULO_FINALIDADE[b.finalidade]}, ${
        foraDeUso ? ROTULO_STATUS_BAIA[b.status] : `${b.quantidadeAtual} de ${b.capacidadeMaxima}`
      }`}
    >
      <p className="font-condensed text-lg font-bold leading-none">{b.codigo}</p>
      <p className="mt-0.5 truncate text-xs">{ROTULO_FINALIDADE[b.finalidade]}</p>
      {foraDeUso ? (
        <p className="mt-1.5 text-xs font-semibold text-stone-600">
          {ROTULO_STATUS_BAIA[b.status]}
        </p>
      ) : (
        <p className="mt-1 font-condensed text-xl font-bold tabular-nums leading-none">
          {b.quantidadeAtual}
          <span className="text-sm font-semibold text-stone-400">/{b.capacidadeMaxima}</span>
        </p>
      )}
      {!foraDeUso && (
        // Nível de ocupação: preenche a baia de baixo para cima
        <span
          aria-hidden
          className={`absolute inset-x-0 bottom-0 ${lotada ? "bg-brinco" : "bg-pasto-200"}`}
          style={{ height: `${pct * 14}px` }}
        />
      )}
    </Link>
  );
}

function Legenda() {
  const itens = [
    { rotulo: "Com animais", cls: "border-pasto-300 bg-white" },
    { rotulo: "Lotada", cls: "border-brinco-escuro bg-brinco" },
    { rotulo: "Vazia", cls: "border-dashed border-stone-300 bg-white" },
    { rotulo: "Fora de uso", cls: "piso-interditado border-stone-300" }
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-stone-600">
      {itens.map((i) => (
        <li key={i.rotulo} className="flex items-center gap-1.5">
          <span aria-hidden className={`h-3.5 w-3.5 rounded-sm border-2 ${i.cls}`} />
          {i.rotulo}
        </li>
      ))}
    </ul>
  );
}
