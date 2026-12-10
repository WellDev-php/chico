import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import {
  useAlojar,
  useBaia,
  useEncerrarOcupacao,
  useMudarStatusBaia,
  useOcupacoes
} from "../hooks/useBaias";
import type { AcaoStatusBaia } from "../api/baias.api";
import { useLotes } from "@/features/lotes/hooks/useLotes";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Brinco } from "@/shared/components/Brinco";
import { Spinner } from "@/shared/components/Spinner";
import { ErrorState } from "@/shared/components/ErrorState";
import { BotaoPrimario, Campo, MensagemErro, Sheet, campoCls } from "@/shared/components/Sheet";
import { ApiError } from "@/shared/lib/apiClient";
import { ROTULO_FINALIDADE, ROTULO_STATUS_BAIA } from "@/shared/lib/rotulos";
import type { Ocupacao } from "@/types/api";

const FORA_DE_USO = ["em_limpeza", "em_manutencao", "interditada"];

const mensagem = (err: unknown) =>
  err instanceof ApiError ? err.message : "Não foi possível concluir. Verifique a conexão.";

type Folha =
  | { tipo: "alojar" }
  | { tipo: "encerrar"; ocupacao: Ocupacao }
  | { tipo: "status"; acao: AcaoStatusBaia; titulo: string; pedeMotivo: boolean };

export function BaiaDetailPage() {
  const { id = "" } = useParams();
  const baia = useBaia(id);
  const ocupacoes = useOcupacoes(id);
  const { hasRole } = useAuth();
  const [folha, setFolha] = useState<Folha | null>(null);

  if (baia.isPending) return <Spinner label="Carregando baia…" />;
  if (baia.isError) return <ErrorState error={baia.error} retry={baia.refetch} />;

  const b = baia.data;
  const gestor = hasRole("owner", "manager");
  const foraDeUso = FORA_DE_USO.includes(b.status);
  const vazia = b.quantidadeAtual === 0;
  const pct = b.capacidadeMaxima ? Math.min(b.quantidadeAtual / b.capacidadeMaxima, 1) : 0;
  const ativas = ocupacoes.data?.filter((o) => o.status === "ativa") ?? [];
  const encerradas = ocupacoes.data?.filter((o) => o.status !== "ativa").slice(0, 5) ?? [];

  const acoesStatus: Extract<Folha, { tipo: "status" }>[] = foraDeUso
    ? [{ tipo: "status", acao: "liberar", titulo: "Liberar baia", pedeMotivo: false }]
    : [
        ...(vazia
          ? [
              {
                tipo: "status" as const,
                acao: "limpeza" as const,
                titulo: "Enviar para limpeza",
                pedeMotivo: false
              }
            ]
          : []),
        { tipo: "status", acao: "manutencao", titulo: "Manutenção", pedeMotivo: true },
        { tipo: "status", acao: "interditar", titulo: "Interditar", pedeMotivo: true }
      ];

  return (
    <div className="pb-28">
      <div className="bg-white px-4 pb-5 pt-3">
        <div className="flex items-center gap-3">
          <Link
            to="/app/baias"
            aria-label="Voltar para a planta"
            className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full active:bg-stone-100"
          >
            <ArrowLeft size={22} className="text-stone-600" />
          </Link>
          <div className="min-w-0 flex-1">
            <h2 className="font-condensed text-3xl font-bold leading-none text-stone-900">
              {b.codigo}
            </h2>
            <p className="text-stone-500">
              {ROTULO_FINALIDADE[b.finalidade]}
              {b.nome ? ` — ${b.nome}` : ""}
            </p>
          </div>
          <span
            className={`rounded-md px-2.5 py-1 text-sm font-semibold ${
              foraDeUso
                ? "piso-interditado text-stone-700"
                : vazia
                  ? "bg-stone-100 text-stone-600"
                  : "bg-pasto-50 text-pasto-800"
            }`}
          >
            {ROTULO_STATUS_BAIA[b.status]}
          </span>
        </div>
        {foraDeUso && b.motivoStatus && (
          <p className="mt-2 text-sm text-stone-600">Motivo: {b.motivoStatus}</p>
        )}

        <p className="mt-4 font-condensed text-4xl font-bold tabular-nums text-stone-900">
          {b.quantidadeAtual}
          <span className="ml-2 font-sans text-base font-normal text-stone-500">
            de {b.capacidadeMaxima} vagas ocupadas
          </span>
        </p>
        <div className="mt-2 h-3 overflow-hidden rounded-sm bg-stone-200">
          <div
            className={`h-full ${pct >= 1 ? "bg-brinco" : "bg-pasto-600"}`}
            style={{ width: `${pct * 100}%` }}
          />
        </div>
      </div>

      <section className="pt-5">
        <div className="flex items-baseline justify-between px-4 pb-2">
          <h3 className="font-semibold text-stone-800">Lotes nesta baia</h3>
          {gestor && !foraDeUso && b.quantidadeAtual < b.capacidadeMaxima && (
            <button
              onClick={() => setFolha({ tipo: "alojar" })}
              className="font-semibold text-pasto-700 underline underline-offset-2"
            >
              Alojar lote
            </button>
          )}
        </div>
        {ocupacoes.isPending ? (
          <Spinner />
        ) : ativas.length === 0 ? (
          <p className="px-4 text-stone-500">Nenhum lote alojado.</p>
        ) : (
          <ul className="divide-y divide-stone-200 border-y border-stone-200 bg-white">
            {ativas.map((o) => (
              <li key={o._id} className="flex items-center gap-3 px-4 py-3">
                {o.lote && <Brinco codigo={o.lote.codigo} tamanho="p" />}
                <div className="min-w-0 flex-1">
                  {o.lote ? (
                    <Link
                      to={`/app/lotes/${o.lote._id}`}
                      className="font-semibold text-stone-900 underline-offset-2 hover:underline"
                    >
                      {o.lote.nome}
                    </Link>
                  ) : (
                    <p className="font-semibold text-stone-900">Lote removido</p>
                  )}
                  <p className="text-sm text-stone-500">
                    {o.quantidadeInicial} animais desde{" "}
                    {new Date(o.dataEntrada).toLocaleDateString("pt-BR")}
                  </p>
                </div>
                {gestor && (
                  <button
                    onClick={() => setFolha({ tipo: "encerrar", ocupacao: o })}
                    className="rounded-lg border-2 border-stone-300 px-3 py-2 text-sm font-semibold text-stone-700"
                  >
                    Retirar
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {gestor && (
        <section className="px-4 pt-6">
          <h3 className="mb-2 font-semibold text-stone-800">Situação da baia</h3>
          <div className="flex flex-wrap gap-2">
            {acoesStatus.map((a) => (
              <button
                key={a.acao}
                onClick={() => setFolha(a)}
                className="rounded-lg border-2 border-stone-300 bg-white px-4 py-2.5 font-semibold text-stone-800 active:scale-95"
              >
                {a.titulo}
              </button>
            ))}
          </div>
          {!vazia && !foraDeUso && (
            <p className="mt-2 text-sm text-stone-500">
              A limpeza fica disponível quando a baia estiver vazia.
            </p>
          )}
        </section>
      )}

      {encerradas.length > 0 && (
        <section className="pt-6">
          <h3 className="px-4 pb-2 font-semibold text-stone-800">Estadias anteriores</h3>
          <ul className="divide-y divide-stone-200 border-y border-stone-200 bg-white">
            {encerradas.map((o) => (
              <li key={o._id} className="px-4 py-2.5 text-sm text-stone-600">
                <span className="font-semibold text-stone-800">{o.lote?.codigo ?? "—"}</span>{" "}
                {new Date(o.dataEntrada).toLocaleDateString("pt-BR")}
                {o.dataSaida ? ` a ${new Date(o.dataSaida).toLocaleDateString("pt-BR")}` : ""},{" "}
                {o.quantidadeInicial} animais
              </li>
            ))}
          </ul>
        </section>
      )}

      {folha?.tipo === "alojar" && (
        <FormAlojar
          baiaId={b._id}
          vagas={b.capacidadeMaxima - b.quantidadeAtual}
          onClose={() => setFolha(null)}
        />
      )}
      {folha?.tipo === "encerrar" && (
        <FormEncerrar baiaId={b._id} ocupacao={folha.ocupacao} onClose={() => setFolha(null)} />
      )}
      {folha?.tipo === "status" && (
        <FormStatus
          baiaId={b._id}
          acao={folha.acao}
          titulo={folha.titulo}
          pedeMotivo={folha.pedeMotivo}
          onClose={() => setFolha(null)}
        />
      )}
    </div>
  );
}

function FormAlojar({
  baiaId,
  vagas,
  onClose
}: {
  baiaId: string;
  vagas: number;
  onClose: () => void;
}) {
  const alojar = useAlojar(baiaId);
  const { data: lotes } = useLotes();
  const [loteId, setLoteId] = useState("");
  const [quantidade, setQuantidade] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const ativos = lotes?.filter((l) => l.status === "ativo") ?? [];

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    try {
      await alojar.mutateAsync({ loteId, quantidade: Number(quantidade) });
      onClose();
    } catch (err) {
      setErro(mensagem(err));
    }
  }

  return (
    <Sheet titulo="Alojar lote" onClose={onClose}>
      <form onSubmit={enviar} className="space-y-4">
        <Campo rotulo="Lote">
          <select
            required
            value={loteId}
            onChange={(e) => setLoteId(e.target.value)}
            className={campoCls}
          >
            <option value="" disabled>
              Selecione o lote
            </option>
            {ativos.map((l) => (
              <option key={l._id} value={l._id}>
                {l.codigo} — {l.nome}
              </option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="Animais" dica={`A baia tem ${vagas} vagas livres.`}>
          <input
            required
            type="number"
            min={1}
            max={vagas}
            step={1}
            inputMode="numeric"
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            className={campoCls}
          />
        </Campo>
        <MensagemErro texto={erro} />
        <BotaoPrimario carregando={alojar.isPending} textoCarregando="Alojando…">
          Alojar lote
        </BotaoPrimario>
      </form>
    </Sheet>
  );
}

function FormEncerrar({
  baiaId,
  ocupacao,
  onClose
}: {
  baiaId: string;
  ocupacao: Ocupacao;
  onClose: () => void;
}) {
  const encerrar = useEncerrarOcupacao(baiaId);
  const [politica, setPolitica] = useState<"em_limpeza" | "disponivel">("em_limpeza");
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    try {
      await encerrar.mutateAsync({ ocupacaoId: ocupacao._id, politicaPosSaida: politica });
      onClose();
    } catch (err) {
      setErro(mensagem(err));
    }
  }

  return (
    <Sheet titulo={`Retirar ${ocupacao.lote?.codigo ?? "lote"}`} onClose={onClose}>
      <form onSubmit={enviar} className="space-y-4">
        <p className="text-stone-600">
          Os {ocupacao.quantidadeInicial} animais deste lote saem da baia. Se a baia ficar vazia,
          ela vai para:
        </p>
        <fieldset className="space-y-2">
          {(
            [
              ["em_limpeza", "Limpeza", "Recomendado entre um lote e outro (vazio sanitário)."],
              ["disponivel", "Disponível", "A baia já pode receber outro lote."]
            ] as const
          ).map(([valor, rotulo, dica]) => (
            <label
              key={valor}
              className={`flex cursor-pointer gap-3 rounded-lg border-2 p-3 ${politica === valor ? "border-pasto-700 bg-pasto-50" : "border-stone-200 bg-white"}`}
            >
              <input
                type="radio"
                name="politica"
                value={valor}
                checked={politica === valor}
                onChange={() => setPolitica(valor)}
                className="mt-1 accent-pasto-700"
              />
              <span>
                <span className="block font-semibold text-stone-900">{rotulo}</span>
                <span className="text-sm text-stone-500">{dica}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <MensagemErro texto={erro} />
        <BotaoPrimario carregando={encerrar.isPending} textoCarregando="Retirando…">
          Retirar lote da baia
        </BotaoPrimario>
      </form>
    </Sheet>
  );
}

function FormStatus({
  baiaId,
  acao,
  titulo,
  pedeMotivo,
  onClose
}: {
  baiaId: string;
  acao: AcaoStatusBaia;
  titulo: string;
  pedeMotivo: boolean;
  onClose: () => void;
}) {
  const mudar = useMudarStatusBaia(baiaId);
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    try {
      await mudar.mutateAsync({ acao, motivo: motivo.trim() || undefined });
      onClose();
    } catch (err) {
      setErro(mensagem(err));
    }
  }

  return (
    <Sheet titulo={titulo} onClose={onClose}>
      <form onSubmit={enviar} className="space-y-4">
        {pedeMotivo ? (
          <Campo rotulo="Motivo">
            <input
              required
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder={
                acao === "interditar" ? "Ex.: suspeita sanitária" : "Ex.: bebedouro quebrado"
              }
              className={campoCls}
            />
          </Campo>
        ) : (
          <p className="text-stone-600">
            {acao === "liberar"
              ? "A baia volta a receber animais."
              : "A baia fica indisponível até ser liberada."}
          </p>
        )}
        <MensagemErro texto={erro} />
        <BotaoPrimario carregando={mudar.isPending} textoCarregando="Salvando…">
          {titulo}
        </BotaoPrimario>
      </form>
    </Sheet>
  );
}
