import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useCobertura, useDiagnostico, useMatriz, useSaidaMatriz } from "../hooks/useReproducao";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Brinco } from "@/shared/components/Brinco";
import { Spinner } from "@/shared/components/Spinner";
import { ErrorState } from "@/shared/components/ErrorState";
import { BotaoPrimario, Campo, MensagemErro, Sheet, campoCls } from "@/shared/components/Sheet";
import { ApiError } from "@/shared/lib/apiClient";
import type { Gestacao, Parto, StatusGestacao } from "@/types/api";

const DIA = 86_400_000;
const data = (s: string) => new Date(s).toLocaleDateString("pt-BR");
const mensagem = (err: unknown) =>
  err instanceof ApiError ? err.message : "Não foi possível concluir. Verifique a conexão.";

const ROTULO_GESTACAO: Record<StatusGestacao, string> = {
  em_andamento: "Coberta",
  confirmada: "Gestante",
  vazia: "Vazia (repetiu)",
  aborto: "Aborto",
  parida: "Pariu"
};

type Folha = "cobertura" | "diagnostico" | "saida" | null;

export function MatrizDetailPage() {
  const { id = "" } = useParams();
  const detalhe = useMatriz(id);
  const { hasRole } = useAuth();
  const [folha, setFolha] = useState<Folha>(null);

  if (detalhe.isPending) return <Spinner label="Carregando matriz…" />;
  if (detalhe.isError) return <ErrorState error={detalhe.error} retry={detalhe.refetch} />;

  const { matriz, gestacoes, partos, resumo } = detalhe.data;
  const aberta = gestacoes.find((g) => g.status === "em_andamento" || g.status === "confirmada");
  const ativa = matriz.status === "ativa";
  const diasGestacao = aberta
    ? Math.floor((Date.now() - new Date(aberta.dataCobertura).getTime()) / DIA)
    : 0;

  return (
    <div className="pb-28">
      <div className="flex items-start gap-4 bg-white px-4 pb-5 pt-3">
        <Link
          to="/app/matrizes"
          aria-label="Voltar para matrizes"
          className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full active:bg-stone-100"
        >
          <ArrowLeft size={22} className="text-stone-600" />
        </Link>
        <Brinco codigo={matriz.identificacao} tamanho="g" className="-mt-1" />
        <div className="min-w-0 flex-1 pt-1">
          <p className="text-sm font-semibold text-stone-600 first-letter:uppercase">
            {matriz.categoria}
            {matriz.raca ? ` — ${matriz.raca}` : ""}
          </p>
          <h2 className="mt-0.5 font-condensed text-2xl font-bold leading-tight text-stone-900">
            {!ativa
              ? matriz.status === "morta"
                ? "Morta"
                : "Descartada"
              : aberta
                ? `${ROTULO_GESTACAO[aberta.status]}, ${diasGestacao} dias`
                : "Vazia"}
          </h2>
          {aberta && (
            <p className="text-sm text-stone-500">
              Parto previsto para {data(aberta.previsaoParto)}
            </p>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-2 divide-x divide-stone-200 border-y border-stone-200 bg-white">
        <div className="px-3 py-3 text-center">
          <dt className="text-sm text-stone-500">Partos</dt>
          <dd className="font-condensed text-2xl font-bold">{resumo.partos}</dd>
        </div>
        <div className="px-3 py-3 text-center">
          <dt className="text-sm text-stone-500">Nascidos vivos por parto</dt>
          <dd className="font-condensed text-2xl font-bold">
            {resumo.mediaNascidosVivos != null
              ? resumo.mediaNascidosVivos.toLocaleString("pt-BR")
              : "—"}
          </dd>
        </div>
      </dl>

      {ativa && (
        <section className="px-4 pt-5">
          <h3 className="mb-2 font-semibold text-stone-800">Registrar</h3>
          <div className="flex flex-wrap gap-2">
            {!aberta && <Botao onClick={() => setFolha("cobertura")}>Cobertura</Botao>}
            {aberta && <Botao onClick={() => setFolha("diagnostico")}>Diagnóstico</Botao>}
            {hasRole("owner", "manager") && (
              <Botao onClick={() => setFolha("saida")}>Saída do plantel</Botao>
            )}
          </div>
          {aberta && aberta.status === "confirmada" && (
            <p className="mt-2 text-sm text-stone-500">
              O parto é registrado em Manejo, pelo brinco da matriz.
            </p>
          )}
        </section>
      )}

      <section className="pt-6">
        <h3 className="px-4 pb-2 font-semibold text-stone-800">Histórico reprodutivo</h3>
        {gestacoes.length === 0 && partos.length === 0 ? (
          <p className="px-4 text-stone-500">Nenhuma cobertura registrada.</p>
        ) : (
          <ol className="divide-y divide-stone-200 border-y border-stone-200 bg-white">
            {gestacoes.map((g) => (
              <LinhaGestacao key={g._id} g={g} partos={partos} />
            ))}
          </ol>
        )}
      </section>

      {folha === "cobertura" && (
        <FormCobertura matrizId={matriz._id} onClose={() => setFolha(null)} />
      )}
      {folha === "diagnostico" && aberta && (
        <FormDiagnostico gestacao={aberta} onClose={() => setFolha(null)} />
      )}
      {folha === "saida" && <FormSaida matrizId={matriz._id} onClose={() => setFolha(null)} />}
    </div>
  );
}

function Botao({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="rounded-lg border-2 border-stone-300 bg-white px-4 py-2.5 font-semibold text-stone-800 active:scale-95"
    >
      {children}
    </button>
  );
}

function LinhaGestacao({ g, partos }: { g: Gestacao; partos: Parto[] }) {
  const parto = partos.find((p) => p.gestacao === g._id);
  return (
    <li className="px-4 py-3">
      <p className="flex justify-between font-semibold text-stone-900">
        <span>{ROTULO_GESTACAO[g.status]}</span>
        <span className="text-sm font-normal text-stone-500">
          coberta em {data(g.dataCobertura)}
        </span>
      </p>
      <p className="text-sm text-stone-500">
        {g.tipoCobertura === "inseminacao" ? "Inseminação" : "Monta natural"}
        {g.reprodutorIdentificacao ? `, reprodutor ${g.reprodutorIdentificacao}` : ""}
        {parto
          ? `. Pariu ${parto.leitegada.nascidosVivos} vivos de ${parto.leitegada.totalNascidos}`
          : ""}
      </p>
    </li>
  );
}

function FormCobertura({ matrizId, onClose }: { matrizId: string; onClose: () => void }) {
  const cobrir = useCobertura(matrizId);
  const hoje = new Date().toISOString().slice(0, 10);
  const [dia, setDia] = useState(hoje);
  const [tipo, setTipo] = useState<"inseminacao" | "natural">("inseminacao");
  const [reprodutor, setReprodutor] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const previsao = new Date(new Date(`${dia}T12:00:00`).getTime() + 114 * DIA);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    try {
      await cobrir.mutateAsync({
        data: new Date(`${dia}T12:00:00`).toISOString(),
        tipoCobertura: tipo,
        reprodutorIdentificacao: reprodutor.trim() || undefined
      });
      onClose();
    } catch (err) {
      setErro(mensagem(err));
    }
  }

  return (
    <Sheet titulo="Registrar cobertura" onClose={onClose}>
      <form onSubmit={enviar} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Data">
            <input
              type="date"
              required
              max={hoje}
              value={dia}
              onChange={(e) => setDia(e.target.value)}
              className={campoCls}
            />
          </Campo>
          <Campo rotulo="Tipo">
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as typeof tipo)}
              className={campoCls}
            >
              <option value="inseminacao">Inseminação</option>
              <option value="natural">Monta natural</option>
            </select>
          </Campo>
        </div>
        <Campo rotulo="Reprodutor ou dose (opcional)">
          <input
            value={reprodutor}
            onChange={(e) => setReprodutor(e.target.value)}
            placeholder="Ex.: R-03"
            className={campoCls}
          />
        </Campo>
        <p className="text-stone-600">
          Parto previsto para <strong>{previsao.toLocaleDateString("pt-BR")}</strong> (114 dias).
        </p>
        <MensagemErro texto={erro} />
        <BotaoPrimario carregando={cobrir.isPending} textoCarregando="Registrando…">
          Registrar cobertura
        </BotaoPrimario>
      </form>
    </Sheet>
  );
}

function FormDiagnostico({ gestacao, onClose }: { gestacao: Gestacao; onClose: () => void }) {
  const diagnosticar = useDiagnostico();
  const [erro, setErro] = useState<string | null>(null);

  async function registrar(resultado: "positivo" | "negativo" | "aborto") {
    setErro(null);
    try {
      await diagnosticar.mutateAsync({ gestacaoId: gestacao._id, resultado });
      onClose();
    } catch (err) {
      setErro(mensagem(err));
    }
  }

  const opcoes =
    gestacao.status === "em_andamento"
      ? ([
          ["positivo", "Prenhe", "Ultrassom positivo ou não voltou ao cio"],
          ["negativo", "Vazia", "Repetiu o cio; libera para nova cobertura"]
        ] as const)
      : ([["aborto", "Abortou", "Encerra a gestação"]] as const);

  return (
    <Sheet titulo="Diagnóstico de gestação" onClose={onClose}>
      <div className="space-y-2">
        {opcoes.map(([valor, rotulo, dica]) => (
          <button
            key={valor}
            disabled={diagnosticar.isPending}
            onClick={() => registrar(valor)}
            className="block w-full rounded-lg border-2 border-stone-200 bg-white p-3 text-left active:scale-98 disabled:opacity-60"
          >
            <span className="block font-semibold text-stone-900">{rotulo}</span>
            <span className="text-sm text-stone-500">{dica}</span>
          </button>
        ))}
        <MensagemErro texto={erro} />
      </div>
    </Sheet>
  );
}

function FormSaida({ matrizId, onClose }: { matrizId: string; onClose: () => void }) {
  const saida = useSaidaMatriz(matrizId);
  const [tipo, setTipo] = useState<"descartada" | "morta">("descartada");
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    try {
      await saida.mutateAsync({ tipo, motivo: motivo.trim() || undefined });
      onClose();
    } catch (err) {
      setErro(mensagem(err));
    }
  }

  return (
    <Sheet titulo="Saída do plantel" onClose={onClose}>
      <form onSubmit={enviar} className="space-y-4">
        <Campo rotulo="O que aconteceu">
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as typeof tipo)}
            className={campoCls}
          >
            <option value="descartada">Descarte</option>
            <option value="morta">Morte</option>
          </select>
        </Campo>
        <Campo rotulo="Motivo">
          <input
            required
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ex.: baixa produtividade, problema de casco"
            className={campoCls}
          />
        </Campo>
        <p className="text-sm text-stone-500">
          A matriz sai da lista ativa; o histórico continua guardado.
        </p>
        <MensagemErro texto={erro} />
        <BotaoPrimario carregando={saida.isPending} textoCarregando="Registrando…">
          Registrar saída
        </BotaoPrimario>
      </form>
    </Sheet>
  );
}
