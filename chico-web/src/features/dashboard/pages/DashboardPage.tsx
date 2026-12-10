import { Link } from "react-router-dom";
import { Syringe } from "lucide-react";
import { useBaias } from "@/features/baias/hooks/useBaias";
import { useLotes, useMortalidadeGranja } from "@/features/lotes/hooks/useLotes";
import { useReforcosPendentes } from "@/features/vacinacoes/hooks/useReforcosPendentes";
import { usePartosPrevistos } from "@/features/reproducao/hooks/useReproducao";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Spinner } from "@/shared/components/Spinner";
import { Brinco } from "@/shared/components/Brinco";
import { COR_FASE, ROTULO_CAUSA_MORTE, ROTULO_FASE } from "@/shared/lib/rotulos";
import type { FaseProdutiva, Lote, MortalidadeGranja, Vacinacao } from "@/types/api";

const DIA_MS = 24 * 60 * 60 * 1000;

function prazoDoReforco(dataPrevista: string | null) {
  if (!dataPrevista) return { texto: "Sem data prevista", atrasado: false };
  const dias = Math.ceil((new Date(dataPrevista).getTime() - Date.now()) / DIA_MS);
  if (dias < 0)
    return { texto: `Atrasado há ${-dias} ${-dias === 1 ? "dia" : "dias"}`, atrasado: true };
  if (dias === 0) return { texto: "Vence hoje", atrasado: true };
  return { texto: `Vence em ${dias} ${dias === 1 ? "dia" : "dias"}`, atrasado: false };
}

function codigoDoLote(v: Vacinacao) {
  if (v.lote && typeof v.lote === "object") return v.lote.codigo;
  return v.animalIdentificacao ?? "—";
}

export function DashboardPage() {
  const { user } = useAuth();
  const baias = useBaias();
  const lotes = useLotes();
  const reforcos = useReforcosPendentes();
  const mortalidade = useMortalidadeGranja(30);
  const previstos = usePartosPrevistos(7);

  if (baias.isPending || lotes.isPending) return <Spinner />;

  const ativos = lotes.data?.filter((l) => l.status === "ativo") ?? [];
  const capacidade = baias.data?.reduce((s, b) => s + b.capacidadeMaxima, 0) ?? 0;
  const ocupadas = baias.data?.reduce((s, b) => s + b.quantidadeAtual, 0) ?? 0;
  const pendentes = [...(reforcos.data ?? [])].sort(
    (a, b) =>
      new Date(a.reforco.dataPrevista ?? 0).getTime() -
      new Date(b.reforco.dataPrevista ?? 0).getTime()
  );

  return (
    <div className="space-y-7 px-4 pb-28 pt-5">
      <div>
        <p className="text-stone-500 first-letter:uppercase">
          {new Date().toLocaleDateString("pt-BR", {
            weekday: "long",
            day: "numeric",
            month: "long"
          })}
        </p>
        <h2 className="font-condensed text-3xl font-bold text-stone-900">
          Bom trabalho, {user?.name.split(" ")[0]}
        </h2>
      </div>

      {pendentes.length > 0 && (
        <section aria-labelledby="titulo-vacinas">
          <h3
            id="titulo-vacinas"
            className="mb-2 flex items-center gap-2 font-semibold text-celeiro"
          >
            <Syringe size={18} />
            Reforços de vacina pendentes
          </h3>
          <ul className="divide-y divide-celeiro/15 overflow-hidden rounded-lg border border-celeiro/30 bg-celeiro-claro">
            {pendentes.map((v) => {
              const prazo = prazoDoReforco(v.reforco.dataPrevista);
              return (
                <li key={v._id} className="flex items-center gap-3 px-3 py-2.5">
                  <Brinco codigo={codigoDoLote(v)} tamanho="p" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-stone-900">{v.vacina.nome}</p>
                    <p className="text-sm text-stone-600">{v.quantidadeAnimais} animais</p>
                  </div>
                  <p
                    className={`text-right text-sm font-semibold ${
                      prazo.atrasado ? "text-celeiro" : "text-stone-700"
                    }`}
                  >
                    {prazo.texto}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {previstos.data && previstos.data.length > 0 && (
        <section aria-labelledby="titulo-partos">
          <div className="mb-2 flex items-baseline justify-between">
            <h3 id="titulo-partos" className="font-semibold text-stone-800">
              Partos previstos na semana
            </h3>
            <Link
              to="/app/matrizes"
              className="text-sm font-semibold text-pasto-700 underline-offset-2 hover:underline"
            >
              Ver matrizes
            </Link>
          </div>
          <ul className="flex gap-3 overflow-x-auto pb-1">
            {previstos.data.map((p) => (
              <li key={p.gestacaoId}>
                <Link
                  to={`/app/matrizes/${p.matriz._id}`}
                  className="flex w-24 flex-col items-center rounded-lg border border-stone-200 bg-white px-2 pb-2 pt-3 text-center"
                >
                  <Brinco codigo={p.matriz.identificacao} tamanho="p" />
                  <span
                    className={`mt-1 text-sm font-semibold ${p.diasParaParto <= 0 ? "text-celeiro" : "text-stone-700"}`}
                  >
                    {p.diasParaParto < 0
                      ? `${-p.diasParaParto} ${p.diasParaParto === -1 ? "dia" : "dias"} de atraso`
                      : p.diasParaParto === 0
                        ? "Hoje"
                        : `Em ${p.diasParaParto} ${p.diasParaParto === 1 ? "dia" : "dias"}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Rebanho lotes={ativos} />

      {mortalidade.data && <Mortalidade dados={mortalidade.data} />}

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h3 className="font-semibold text-stone-800">Ocupação das baias</h3>
          <Link
            to="/app/baias"
            className="text-sm font-semibold text-pasto-700 underline-offset-2 hover:underline"
          >
            Ver planta
          </Link>
        </div>
        <p className="font-condensed text-4xl font-bold tabular-nums text-stone-900">
          {capacidade ? Math.round((ocupadas / capacidade) * 100) : 0}%
          <span className="ml-2 font-sans text-base font-normal text-stone-500">
            {ocupadas} de {capacidade} vagas
          </span>
        </p>
        <div className="mt-2 h-3 overflow-hidden rounded-sm bg-stone-200">
          <div
            className="h-full bg-pasto-600"
            style={{ width: capacidade ? `${(ocupadas / capacidade) * 100}%` : 0 }}
          />
        </div>
      </section>
    </div>
  );
}

function Rebanho({ lotes }: { lotes: Lote[] }) {
  const porFase = new Map<FaseProdutiva, number>();
  for (const l of lotes) porFase.set(l.fase, (porFase.get(l.fase) ?? 0) + (l.quantidadeAtual ?? 0));
  const total = [...porFase.values()].reduce((s, n) => s + n, 0);
  const fases = [...porFase.entries()].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);

  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="font-semibold text-stone-800">Plantel por fase</h3>
        <Link
          to="/app/lotes"
          className="text-sm font-semibold text-pasto-700 underline-offset-2 hover:underline"
        >
          {lotes.length} lotes ativos
        </Link>
      </div>
      <p className="font-condensed text-4xl font-bold tabular-nums text-stone-900">
        {total}
        <span className="ml-2 font-sans text-base font-normal text-stone-500">animais</span>
      </p>
      {total > 0 && (
        <>
          <div className="mt-2 flex h-3 gap-0.5 overflow-hidden rounded-sm">
            {fases.map(([fase, n]) => (
              <div key={fase} style={{ flexGrow: n, backgroundColor: COR_FASE[fase] }} />
            ))}
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
            {fases.map(([fase, n]) => (
              <li key={fase} className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: COR_FASE[fase] }}
                />
                <span className="flex-1 text-stone-600">{ROTULO_FASE[fase]}</span>
                <span className="font-semibold tabular-nums text-stone-900">{n}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function Mortalidade({ dados }: { dados: MortalidadeGranja }) {
  const maior = Math.max(1, ...dados.porCausa.map((c) => c.quantidade));
  return (
    <section>
      <h3 className="mb-2 font-semibold text-stone-800">
        Mortalidade nos últimos {dados.dias} dias
      </h3>
      <p className="font-condensed text-4xl font-bold tabular-nums text-stone-900">
        {dados.mortalidadePct != null
          ? `${dados.mortalidadePct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`
          : "0%"}
        <span className="ml-2 font-sans text-base font-normal text-stone-500">
          {dados.mortes} {dados.mortes === 1 ? "morte" : "mortes"}
        </span>
      </p>
      {dados.porCausa.length > 0 ? (
        <ul className="mt-3 space-y-1.5 text-sm">
          {dados.porCausa.map((c) => (
            <li key={c.causa} className="flex items-center gap-3">
              <span className="w-40 shrink-0 text-stone-600">{ROTULO_CAUSA_MORTE[c.causa]}</span>
              <span className="h-2.5 flex-1 overflow-hidden rounded-sm bg-stone-200">
                <span
                  className="block h-full bg-celeiro"
                  style={{ width: `${(c.quantidade / maior) * 100}%` }}
                />
              </span>
              <span className="w-6 text-right font-semibold tabular-nums text-stone-900">
                {c.quantidade}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-stone-500">Nenhuma morte registrada no período.</p>
      )}
    </section>
  );
}
