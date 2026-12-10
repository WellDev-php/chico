import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import {
  useIndicadoresLote,
  useLote,
  useLotes,
  useMovimentacoes,
  useMovimentar
} from "../hooks/useLotes";
import type { AcaoMovimentacao } from "../api/lotes.api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Brinco } from "@/shared/components/Brinco";
import { Spinner } from "@/shared/components/Spinner";
import { ErrorState } from "@/shared/components/ErrorState";
import { BotaoPrimario, Campo, MensagemErro, Sheet, campoCls } from "@/shared/components/Sheet";
import { ApiError } from "@/shared/lib/apiClient";
import { COR_FASE, ROTULO_CAUSA_MORTE, ROTULO_FASE, type CausaMorte } from "@/shared/lib/rotulos";
import type { Movimentacao, TipoMovimentacao } from "@/types/api";

const ROTULO_MOV: Record<TipoMovimentacao, string> = {
  entrada_inicial: "Alojamento do lote",
  entrada: "Entrada de animais",
  saida: "Saída",
  morte: "Morte",
  venda: "Venda",
  abate: "Abate",
  ajuste: "Ajuste de contagem",
  transferencia_entrada: "Recebidos de outro lote",
  transferencia_saida: "Transferidos para outro lote"
};

type Papel = "owner" | "manager" | "worker";

const ACOES: { acao: AcaoMovimentacao; rotulo: string; titulo: string; papeis: Papel[] }[] = [
  {
    acao: "morte",
    rotulo: "Morte",
    titulo: "Registrar morte",
    papeis: ["owner", "manager", "worker"]
  },
  { acao: "venda", rotulo: "Venda", titulo: "Registrar venda", papeis: ["owner", "manager"] },
  { acao: "abate", rotulo: "Abate", titulo: "Registrar abate", papeis: ["owner", "manager"] },
  {
    acao: "entrada",
    rotulo: "Entrada",
    titulo: "Entrada de animais",
    papeis: ["owner", "manager"]
  },
  {
    acao: "transferencia",
    rotulo: "Transferir",
    titulo: "Transferir animais",
    papeis: ["owner", "manager"]
  }
];

const dataCurta = (s: string) =>
  new Date(s).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");

const numero = (n: number, casas = 1) =>
  n.toLocaleString("pt-BR", { maximumFractionDigits: casas });

function detalheDaMovimentacao(m: Movimentacao) {
  const partes = [dataCurta(m.data ?? m.createdAt)];
  if (m.tipo === "morte" && m.causaMorte) partes.push(ROTULO_CAUSA_MORTE[m.causaMorte]);
  if (m.motivo && m.motivo !== "Criação do lote") partes.push(m.motivo);
  return partes.join(" — ");
}

export function LoteDetailPage() {
  const { id = "" } = useParams();
  const lote = useLote(id);
  const movs = useMovimentacoes(id);
  const indicadores = useIndicadoresLote(id);
  const { hasRole } = useAuth();
  const [acaoAberta, setAcaoAberta] = useState<(typeof ACOES)[number] | null>(null);

  if (lote.isPending) return <Spinner label="Carregando lote…" />;
  if (lote.isError) return <ErrorState error={lote.error} retry={lote.refetch} />;

  const l = lote.data;
  const ind = indicadores.data;
  const carencia = ind?.carencia ?? null;
  const ativo = l.status === "ativo";
  const acoes = ACOES.filter((a) => hasRole(...a.papeis));
  const bloqueadaPorCarencia = (a: AcaoMovimentacao) =>
    Boolean(carencia) && (a === "venda" || a === "abate");
  // Mais recente primeiro na tela; a API devolve em ordem cronológica.
  const historico = [...(movs.data ?? [])].reverse();

  return (
    <div className="pb-28">
      <div className="flex items-start gap-4 bg-white px-4 pb-5 pt-3">
        <Link
          to="/app/lotes"
          aria-label="Voltar para lotes"
          className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full active:bg-stone-100"
        >
          <ArrowLeft size={22} className="text-stone-600" />
        </Link>
        <Brinco codigo={l.codigo} tamanho="g" className="-mt-1" />
        <div className="min-w-0 flex-1 pt-1">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-stone-600">
            <span
              aria-hidden
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: COR_FASE[l.fase] }}
            />
            {ROTULO_FASE[l.fase]}
            {!ativo && (
              <span className="ml-1 rounded bg-stone-200 px-1.5 text-xs capitalize text-stone-700">
                {l.status}
              </span>
            )}
          </p>
          <h2 className="mt-0.5 font-condensed text-2xl font-bold leading-tight text-stone-900">
            {l.nome}
          </h2>
          {ind && <p className="text-sm text-stone-500">{ind.diasDeAlojamento} dias alojado</p>}
        </div>
      </div>

      {carencia && (
        <p
          role="status"
          className="flex items-start gap-2.5 border-t border-celeiro/20 bg-celeiro-claro px-4 py-3 text-celeiro"
        >
          <ShieldAlert size={20} className="mt-0.5 shrink-0" />
          <span>
            <strong className="font-semibold">
              Em carência até {new Date(carencia.ate).toLocaleDateString("pt-BR")}
            </strong>
            {carencia.produto ? ` (${carencia.produto})` : ""}. Venda e abate bloqueados.
          </span>
        </p>
      )}

      <dl className="grid grid-cols-3 border-y border-stone-200 bg-white [&>div:nth-child(-n+3)]:border-b [&>div:not(:nth-child(3n))]:border-r [&>div]:border-stone-200">
        <Indicador rotulo="Animais" valor={String(l.quantidadeAtual ?? "—")} />
        <Indicador
          rotulo="Peso médio"
          valor={l.pesoMedioAtual ? `${numero(l.pesoMedioAtual)} kg` : "—"}
        />
        <Indicador
          rotulo="GMD"
          valor={ind?.gmdKg != null ? `${numero(ind.gmdKg, 3)} kg` : "—"}
          dica="Ganho médio diário entre as duas últimas pesagens"
        />
        <Indicador
          rotulo="Mortalidade"
          valor={ind?.mortalidadePct != null ? `${numero(ind.mortalidadePct)}%` : "—"}
          dica={ind ? `${ind.mortes} de ${ind.animaisAlojados} animais alojados` : undefined}
          alerta={(ind?.mortalidadePct ?? 0) >= 5}
        />
        <Indicador
          rotulo="Conversão"
          valor={ind?.conversaoAlimentar != null ? numero(ind.conversaoAlimentar, 2) : "—"}
          dica="kg de ração para cada kg ganho pelo lote"
        />
        <Indicador
          rotulo="Ração"
          valor={ind ? `${numero(ind.racaoFornecidaKg, 0)} kg` : "—"}
          dica="Total fornecido ao lote"
        />
      </dl>

      {ind && ind.mortes > 0 && (
        <section className="px-4 pt-5">
          <h3 className="mb-2 font-semibold text-stone-800">Mortes por causa</h3>
          <ul className="space-y-1.5">
            {(Object.entries(ind.mortesPorCausa) as [CausaMorte, number][])
              .sort((a, b) => b[1] - a[1])
              .map(([causa, n]) => (
                <li key={causa} className="flex items-center gap-3">
                  <span className="w-40 shrink-0 text-stone-700">{ROTULO_CAUSA_MORTE[causa]}</span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-sm bg-stone-200">
                    <span
                      className="block h-full bg-celeiro"
                      style={{ width: `${(n / ind.mortes) * 100}%` }}
                    />
                  </span>
                  <span className="w-6 text-right font-semibold tabular-nums">{n}</span>
                </li>
              ))}
          </ul>
        </section>
      )}

      {ativo && acoes.length > 0 && (
        <section className="px-4 pt-5">
          <h3 className="mb-2 font-semibold text-stone-800">Movimentar efetivo</h3>
          <div className="flex flex-wrap gap-2">
            {acoes.map((a) => {
              const bloqueada = bloqueadaPorCarencia(a.acao);
              return (
                <button
                  key={a.acao}
                  disabled={bloqueada}
                  title={bloqueada ? "Bloqueado pela carência" : undefined}
                  onClick={() => setAcaoAberta(a)}
                  className={`rounded-lg border-2 px-4 py-2.5 font-semibold active:scale-95 disabled:cursor-not-allowed disabled:border-dashed disabled:text-stone-400 ${
                    a.acao === "morte"
                      ? "border-celeiro/40 bg-celeiro-claro text-celeiro"
                      : "border-stone-300 bg-white text-stone-800"
                  }`}
                >
                  {a.rotulo}
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="pt-6">
        <h3 className="px-4 pb-2 font-semibold text-stone-800">Histórico do efetivo</h3>
        {movs.isPending ? (
          <Spinner label="Carregando histórico…" />
        ) : historico.length === 0 ? (
          <p className="px-4 text-stone-500">Nenhuma movimentação registrada.</p>
        ) : (
          <ol className="divide-y divide-stone-200 border-y border-stone-200 bg-white">
            {historico.map((m) => (
              <li key={m._id} className="flex items-center gap-3 px-4 py-3">
                <span
                  className={`w-12 text-right font-condensed text-xl font-bold tabular-nums ${
                    m.quantidade < 0 ? "text-celeiro" : "text-pasto-700"
                  }`}
                >
                  {m.quantidade > 0 ? `+${m.quantidade}` : m.quantidade}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-stone-900">{ROTULO_MOV[m.tipo]}</p>
                  <p className="truncate text-sm text-stone-500">{detalheDaMovimentacao(m)}</p>
                </div>
                <p className="text-right text-sm text-stone-500">
                  <span className="block font-condensed text-lg font-bold text-stone-800">
                    {m.quantidadeResultante}
                  </span>
                  saldo
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {acaoAberta && (
        <FormMovimentacao
          loteId={l._id}
          efetivo={l.quantidadeAtual ?? 0}
          acao={acaoAberta.acao}
          titulo={acaoAberta.titulo}
          onClose={() => setAcaoAberta(null)}
        />
      )}
    </div>
  );
}

function Indicador({
  rotulo,
  valor,
  dica,
  alerta = false
}: {
  rotulo: string;
  valor: string;
  dica?: string;
  alerta?: boolean;
}) {
  return (
    <div className="px-3 py-3 text-center" title={dica}>
      <dt className="text-sm text-stone-500">{rotulo}</dt>
      <dd
        className={`font-condensed text-2xl font-bold tabular-nums ${
          alerta ? "text-celeiro" : "text-stone-900"
        }`}
      >
        {valor}
      </dd>
    </div>
  );
}

function FormMovimentacao({
  loteId,
  efetivo,
  acao,
  titulo,
  onClose
}: {
  loteId: string;
  efetivo: number;
  acao: AcaoMovimentacao;
  titulo: string;
  onClose: () => void;
}) {
  const movimentar = useMovimentar(loteId);
  const { data: lotes } = useLotes();
  const [quantidade, setQuantidade] = useState("");
  const [causa, setCausa] = useState<CausaMorte | "">("");
  const [motivo, setMotivo] = useState("");
  const [destino, setDestino] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const saida = acao !== "entrada";
  const ehMorte = acao === "morte";
  const destinos = lotes?.filter((l) => l.status === "ativo" && l._id !== loteId) ?? [];

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    try {
      await movimentar.mutateAsync({
        acao,
        input: {
          quantidade: Number(quantidade),
          causa: ehMorte && causa ? causa : undefined,
          motivo: motivo.trim() || undefined,
          loteDestinoId: acao === "transferencia" ? destino : undefined
        }
      });
      onClose();
    } catch (err) {
      setErro(
        err instanceof ApiError ? err.message : "Não foi possível registrar. Verifique a conexão."
      );
    }
  }

  return (
    <Sheet titulo={titulo} onClose={onClose}>
      <form onSubmit={enviar} className="space-y-4">
        {acao === "transferencia" && (
          <Campo rotulo="Lote de destino">
            <select
              required
              value={destino}
              onChange={(e) => setDestino(e.target.value)}
              className={campoCls}
            >
              <option value="" disabled>
                Selecione
              </option>
              {destinos.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.codigo} — {l.nome}
                </option>
              ))}
            </select>
          </Campo>
        )}
        <Campo
          rotulo="Quantidade de animais"
          dica={saida ? `O lote tem ${efetivo} animais hoje.` : undefined}
        >
          <input
            required
            type="number"
            min={1}
            max={saida ? efetivo : undefined}
            step={1}
            inputMode="numeric"
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            className={campoCls}
          />
        </Campo>
        {ehMorte && (
          <Campo rotulo="Causa da morte">
            <select
              required
              value={causa}
              onChange={(e) => setCausa(e.target.value as CausaMorte)}
              className={campoCls}
            >
              <option value="" disabled>
                Selecione
              </option>
              {(Object.keys(ROTULO_CAUSA_MORTE) as CausaMorte[]).map((c) => (
                <option key={c} value={c}>
                  {ROTULO_CAUSA_MORTE[c]}
                </option>
              ))}
            </select>
          </Campo>
        )}
        <Campo
          rotulo={
            ehMorte
              ? causa === "outra"
                ? "Descreva a causa"
                : "Detalhe (opcional)"
              : "Observação (opcional)"
          }
        >
          <input
            required={ehMorte && causa === "outra"}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            className={campoCls}
          />
        </Campo>
        <MensagemErro texto={erro} />
        <BotaoPrimario carregando={movimentar.isPending} textoCarregando="Registrando…">
          {titulo}
        </BotaoPrimario>
      </form>
    </Sheet>
  );
}
