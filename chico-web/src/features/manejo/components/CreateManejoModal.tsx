import { useState, type FormEvent } from "react";
import { Baby, PiggyBank, Scale, Syringe, Wheat } from "lucide-react";
import { useLotes } from "@/features/lotes/hooks/useLotes";
import { ApiError } from "@/shared/lib/apiClient";
import { BotaoPrimario, Campo, MensagemErro, Sheet, campoCls } from "@/shared/components/Sheet";
import type { FaseProdutiva, FasePesagem, Lote, ViaAplicacao } from "@/types/api";
import { useDesmame, useMatrizes } from "@/features/reproducao/hooks/useReproducao";
import { useQuery } from "@tanstack/react-query";
import { partosApi } from "../api/manejo.api";
import {
  useCadastrarRacao,
  useRacoes,
  useRegistrarFornecimento,
  useRegistrarParto,
  useRegistrarPesagem,
  useRegistrarVacina,
  type TipoManejo
} from "../hooks/useManejo";

const TIPOS: { valor: TipoManejo | "desmame"; rotulo: string; icone: typeof Scale }[] = [
  { valor: "pesagem", rotulo: "Pesagem", icone: Scale },
  { valor: "vacina", rotulo: "Vacina", icone: Syringe },
  { valor: "racao", rotulo: "Ração", icone: Wheat },
  { valor: "parto", rotulo: "Parto", icone: Baby },
  { valor: "desmame", rotulo: "Desmame", icone: PiggyBank }
];

const FASES_PESAGEM: { valor: FasePesagem; rotulo: string }[] = [
  { valor: "entrada_creche", rotulo: "Entrada na creche" },
  { valor: "saida_creche", rotulo: "Saída da creche" },
  { valor: "crescimento", rotulo: "Crescimento" },
  { valor: "terminacao", rotulo: "Terminação" },
  { valor: "pre_abate", rotulo: "Pré-abate" },
  { valor: "matrizes", rotulo: "Matrizes" },
  { valor: "reprodutores", rotulo: "Reprodutores" },
  { valor: "gestacao", rotulo: "Gestação" },
  { valor: "lactacao", rotulo: "Lactação" }
];

// Sugere a fase da pesagem a partir da fase do lote.
const FASE_PESAGEM_DO_LOTE: Record<FaseProdutiva, FasePesagem> = {
  creche: "saida_creche",
  crescimento: "crescimento",
  terminacao: "terminacao",
  maternidade: "lactacao",
  gestacao: "gestacao",
  reproducao: "matrizes",
  reposicao: "matrizes"
};

const VIAS: { valor: ViaAplicacao; rotulo: string }[] = [
  { valor: "intramuscular", rotulo: "Intramuscular" },
  { valor: "subcutanea", rotulo: "Subcutânea" },
  { valor: "oral", rotulo: "Oral" },
  { valor: "intranasal", rotulo: "Intranasal" },
  { valor: "outra", rotulo: "Outra" }
];

function mensagem(err: unknown) {
  return err instanceof ApiError ? err.message : "Não foi possível registrar. Verifique a conexão.";
}

export function CreateManejoModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tipo, setTipo] = useState<TipoManejo | "desmame">("pesagem");
  const { data: lotes } = useLotes();
  if (!open) return null;

  const ativos = lotes?.filter((l) => l.status === "ativo") ?? [];

  return (
    <Sheet titulo="Registrar manejo" onClose={onClose}>
      <div role="tablist" aria-label="Tipo de manejo" className="mb-5 grid grid-cols-5 gap-1">
        {TIPOS.map(({ valor, rotulo, icone: Icone }) => (
          <button
            key={valor}
            role="tab"
            aria-selected={tipo === valor}
            onClick={() => setTipo(valor)}
            className={`flex flex-col items-center gap-1 rounded-lg border-2 py-2.5 text-sm font-semibold ${
              tipo === valor
                ? "border-pasto-700 bg-pasto-50 text-pasto-900"
                : "border-stone-200 bg-white text-stone-500"
            }`}
          >
            <Icone size={20} />
            {rotulo}
          </button>
        ))}
      </div>

      {tipo === "pesagem" && <FormPesagem lotes={ativos} onDone={onClose} />}
      {tipo === "vacina" && <FormVacina lotes={ativos} onDone={onClose} />}
      {tipo === "racao" && <FormRacao lotes={ativos} onDone={onClose} />}
      {tipo === "parto" && <FormParto lotes={ativos} onDone={onClose} />}
      {tipo === "desmame" && <FormDesmame onDone={onClose} />}
    </Sheet>
  );
}

function SelectLote({
  lotes,
  valor,
  onChange
}: {
  lotes: Lote[];
  valor: string;
  onChange: (id: string) => void;
}) {
  return (
    <Campo rotulo="Lote">
      <select
        required
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className={campoCls}
      >
        <option value="" disabled>
          Selecione o lote
        </option>
        {lotes.map((l) => (
          <option key={l._id} value={l._id}>
            {l.codigo} — {l.nome}
          </option>
        ))}
      </select>
    </Campo>
  );
}

function FormPesagem({ lotes, onDone }: { lotes: Lote[]; onDone: () => void }) {
  const registrar = useRegistrarPesagem();
  const [loteId, setLoteId] = useState("");
  const [fase, setFase] = useState<FasePesagem | "">("");
  const [animais, setAnimais] = useState("");
  const [total, setTotal] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const media = Number(total) > 0 && Number(animais) > 0 ? Number(total) / Number(animais) : null;

  function escolherLote(id: string) {
    setLoteId(id);
    const lote = lotes.find((l) => l._id === id);
    if (lote) {
      setFase(FASE_PESAGEM_DO_LOTE[lote.fase]);
      if (!animais && lote.quantidadeAtual) setAnimais(String(lote.quantidadeAtual));
    }
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!fase) return setErro("Escolha a fase da pesagem.");
    try {
      await registrar.mutateAsync({
        tipo: "lote",
        fase,
        loteId,
        quantidadeAnimaisPesados: Number(animais),
        pesoTotal: Number(total)
      });
      onDone();
    } catch (err) {
      setErro(mensagem(err));
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <SelectLote lotes={lotes} valor={loteId} onChange={escolherLote} />
      <Campo rotulo="Fase da pesagem">
        <select
          required
          value={fase}
          onChange={(e) => setFase(e.target.value as FasePesagem)}
          className={campoCls}
        >
          <option value="" disabled>
            Selecione
          </option>
          {FASES_PESAGEM.map((f) => (
            <option key={f.valor} value={f.valor}>
              {f.rotulo}
            </option>
          ))}
        </select>
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Animais pesados">
          <input
            required
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            value={animais}
            onChange={(e) => setAnimais(e.target.value)}
            className={campoCls}
          />
        </Campo>
        <Campo rotulo="Peso total (kg)">
          <input
            required
            type="number"
            min={0.1}
            step="0.1"
            inputMode="decimal"
            value={total}
            onChange={(e) => setTotal(e.target.value)}
            className={campoCls}
          />
        </Campo>
      </div>
      <p className="text-stone-600" aria-live="polite">
        Peso médio:{" "}
        <strong className="font-condensed text-xl text-stone-900">
          {media ? `${media.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg` : "—"}
        </strong>
      </p>
      <MensagemErro texto={erro} />
      <BotaoPrimario carregando={registrar.isPending} textoCarregando="Registrando…">
        Registrar pesagem
      </BotaoPrimario>
    </form>
  );
}

function FormVacina({ lotes, onDone }: { lotes: Lote[]; onDone: () => void }) {
  const registrar = useRegistrarVacina();
  const [loteId, setLoteId] = useState("");
  const [nome, setNome] = useState("");
  const [via, setVia] = useState<ViaAplicacao>("intramuscular");
  const [reforcoDias, setReforcoDias] = useState("");
  const [carencia, setCarencia] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    const dias = Number(reforcoDias);
    try {
      await registrar.mutateAsync({
        alvo: "lote",
        tipo: "preventiva",
        loteId,
        viaAplicacao: via,
        vacina: { nome: nome.trim() },
        reforco: dias > 0 ? { necessario: true, intervaloDias: dias } : undefined,
        carenciaDias: carencia ? Number(carencia) : undefined
      });
      onDone();
    } catch (err) {
      setErro(mensagem(err));
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <SelectLote lotes={lotes} valor={loteId} onChange={setLoteId} />
      <Campo rotulo="Vacina ou medicamento">
        <input
          required
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Ex.: Circovírus (PCV2)"
          className={campoCls}
        />
      </Campo>
      <Campo rotulo="Via de aplicação">
        <select
          value={via}
          onChange={(e) => setVia(e.target.value as ViaAplicacao)}
          className={campoCls}
        >
          {VIAS.map((v) => (
            <option key={v.valor} value={v.valor}>
              {v.rotulo}
            </option>
          ))}
        </select>
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Reforço em (dias)">
          <input
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            value={reforcoDias}
            onChange={(e) => setReforcoDias(e.target.value)}
            className={campoCls}
          />
        </Campo>
        <Campo rotulo="Carência (dias)">
          <input
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={carencia}
            onChange={(e) => setCarencia(e.target.value)}
            className={campoCls}
          />
        </Campo>
      </div>
      <p className="-mt-2 text-sm text-stone-500">
        Deixe em branco o que não se aplica. Na carência, venda e abate do lote ficam bloqueados.
      </p>
      <MensagemErro texto={erro} />
      <BotaoPrimario carregando={registrar.isPending} textoCarregando="Registrando…">
        Registrar vacina
      </BotaoPrimario>
    </form>
  );
}

function FormRacao({ lotes, onDone }: { lotes: Lote[]; onDone: () => void }) {
  const { data: racoes } = useRacoes();
  const registrar = useRegistrarFornecimento();
  const cadastrar = useCadastrarRacao();
  const [loteId, setLoteId] = useState("");
  const [racaoId, setRacaoId] = useState("");
  const [novaRacao, setNovaRacao] = useState("");
  const [quantidade, setQuantidade] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const ativas = racoes?.filter((r) => r.ativa) ?? [];
  const semRacoes = racoes !== undefined && ativas.length === 0;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    try {
      let id = racaoId;
      if (semRacoes) {
        const criada = (await cadastrar.mutateAsync({ nome: novaRacao.trim() })) as { _id: string };
        id = criada._id;
      }
      await registrar.mutateAsync({
        destino: "lote",
        loteId,
        racaoId: id,
        quantidadeFornecida: Number(quantidade)
      });
      onDone();
    } catch (err) {
      setErro(mensagem(err));
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <SelectLote lotes={lotes} valor={loteId} onChange={setLoteId} />
      {semRacoes ? (
        <Campo
          rotulo="Ração"
          dica="Nenhuma ração cadastrada ainda. Ela será cadastrada junto com este registro."
        >
          <input
            required
            value={novaRacao}
            onChange={(e) => setNovaRacao(e.target.value)}
            placeholder="Ex.: Crescimento 1"
            className={campoCls}
          />
        </Campo>
      ) : (
        <Campo rotulo="Ração">
          <select
            required
            value={racaoId}
            onChange={(e) => setRacaoId(e.target.value)}
            className={campoCls}
          >
            <option value="" disabled>
              Selecione a ração
            </option>
            {ativas.map((r) => (
              <option key={r._id} value={r._id}>
                {r.codigo} — {r.nome}
              </option>
            ))}
          </select>
        </Campo>
      )}
      <Campo rotulo="Quantidade fornecida (kg)">
        <input
          required
          type="number"
          min={0.1}
          step="0.1"
          inputMode="decimal"
          value={quantidade}
          onChange={(e) => setQuantidade(e.target.value)}
          className={campoCls}
        />
      </Campo>
      <MensagemErro texto={erro} />
      <BotaoPrimario
        carregando={registrar.isPending || cadastrar.isPending}
        textoCarregando="Registrando…"
      >
        Registrar ração
      </BotaoPrimario>
    </form>
  );
}

function FormParto({ lotes, onDone }: { lotes: Lote[]; onDone: () => void }) {
  const registrar = useRegistrarParto();
  const { data: matrizes } = useMatrizes();
  // Gestantes primeiro: são as que vão parir.
  const sugestoes = [...(matrizes ?? [])].sort(
    (a, b) => (a.gestacao?.diasParaParto ?? 999) - (b.gestacao?.diasParaParto ?? 999)
  );
  const [matriz, setMatriz] = useState("");
  const [loteId, setLoteId] = useState("");
  const [vivos, setVivos] = useState("");
  const [natimortos, setNatimortos] = useState("0");
  const [mumificados, setMumificados] = useState("0");
  const [erro, setErro] = useState<string | null>(null);

  const maternidade = lotes.filter((l) => l.fase === "maternidade");

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    try {
      await registrar.mutateAsync({
        matrizIdentificacao: matriz.trim(),
        loteId: loteId || undefined,
        inicio: new Date().toISOString(),
        leitegada: {
          nascidosVivos: Number(vivos),
          natimortos: Number(natimortos),
          mumificados: Number(mumificados)
        }
      });
      onDone();
    } catch (err) {
      setErro(mensagem(err));
    }
  }

  const numero = (valor: string, set: (v: string) => void, obrigatorio = false) => (
    <input
      required={obrigatorio}
      type="number"
      min={0}
      step={1}
      inputMode="numeric"
      value={valor}
      onChange={(e) => set(e.target.value)}
      className={campoCls}
    />
  );

  return (
    <form onSubmit={enviar} className="space-y-4">
      <Campo
        rotulo="Brinco da matriz"
        dica="Se a matriz estiver cadastrada, o parto encerra a gestação dela."
      >
        <input
          required
          list="matrizes-ativas"
          value={matriz}
          onChange={(e) => setMatriz(e.target.value)}
          placeholder="Ex.: M-102"
          className={campoCls}
        />
        <datalist id="matrizes-ativas">
          {sugestoes.map((m) => (
            <option key={m._id} value={m.identificacao}>
              {m.gestacao?.status === "confirmada"
                ? `parto em ${m.gestacao.diasParaParto} dias`
                : m.categoria}
            </option>
          ))}
        </datalist>
      </Campo>
      {maternidade.length > 0 && (
        <Campo rotulo="Lote da maternidade (opcional)">
          <select value={loteId} onChange={(e) => setLoteId(e.target.value)} className={campoCls}>
            <option value="">Nenhum</option>
            {maternidade.map((l) => (
              <option key={l._id} value={l._id}>
                {l.codigo} — {l.nome}
              </option>
            ))}
          </select>
        </Campo>
      )}
      <div className="grid grid-cols-3 gap-3">
        <Campo rotulo="Vivos">{numero(vivos, setVivos, true)}</Campo>
        <Campo rotulo="Natimortos">{numero(natimortos, setNatimortos)}</Campo>
        <Campo rotulo="Mumificados">{numero(mumificados, setMumificados)}</Campo>
      </div>
      <MensagemErro texto={erro} />
      <BotaoPrimario carregando={registrar.isPending} textoCarregando="Registrando…">
        Registrar parto
      </BotaoPrimario>
    </form>
  );
}

function FormDesmame({ onDone }: { onDone: () => void }) {
  const desmamar = useDesmame();
  const { data: partos, isPending } = useQuery({ queryKey: ["partos"], queryFn: partosApi.listar });
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [quantidade, setQuantidade] = useState("");
  const [peso, setPeso] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  // Leitegadas ainda na maternidade: parto ativo, com vivos e sem desmame.
  const pendentes = (partos ?? []).filter((p) => !p.desmame && p.leitegada.nascidosVivos > 0);
  const vivos = pendentes
    .filter((p) => selecionados.includes(p._id))
    .reduce((s, p) => s + p.leitegada.nascidosVivos, 0);

  function alternar(id: string) {
    setSelecionados((atual) =>
      atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]
    );
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!selecionados.length) return setErro("Escolha ao menos uma leitegada.");
    try {
      await desmamar.mutateAsync({
        partoIds: selecionados,
        quantidade: Number(quantidade),
        pesoMedio: peso ? Number(peso) : undefined
      });
      onDone();
    } catch (err) {
      setErro(mensagem(err));
    }
  }

  if (isPending) return <p className="text-stone-500">Carregando leitegadas…</p>;
  if (!pendentes.length)
    return (
      <p className="text-stone-600">Nenhuma leitegada na maternidade. Registre o parto primeiro.</p>
    );

  return (
    <form onSubmit={enviar} className="space-y-4">
      <fieldset>
        <legend className="mb-1.5 font-semibold text-stone-700">Leitegadas desmamadas</legend>
        <ul className="max-h-48 space-y-1.5 overflow-y-auto">
          {pendentes.map((p) => {
            const idade = Math.floor((Date.now() - new Date(p.inicio).getTime()) / 86_400_000);
            return (
              <li key={p._id}>
                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 px-3 py-2 ${selecionados.includes(p._id) ? "border-pasto-700 bg-pasto-50" : "border-stone-200 bg-white"}`}
                >
                  <input
                    type="checkbox"
                    checked={selecionados.includes(p._id)}
                    onChange={() => alternar(p._id)}
                    className="h-5 w-5 accent-pasto-700"
                  />
                  <span className="flex-1">
                    <span className="font-semibold text-stone-900">
                      Matriz {p.matrizIdentificacao ?? "—"}
                    </span>
                    <span className="block text-sm text-stone-500">
                      {p.leitegada.nascidosVivos} nascidos vivos, {idade}{" "}
                      {idade === 1 ? "dia" : "dias"} de vida
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Leitões desmamados" dica={vivos ? `Nasceram ${vivos} vivos.` : undefined}>
          <input
            required
            type="number"
            min={1}
            max={vivos || undefined}
            step={1}
            inputMode="numeric"
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            className={campoCls}
          />
        </Campo>
        <Campo rotulo="Peso médio (kg)">
          <input
            type="number"
            min={0.1}
            step="0.1"
            inputMode="decimal"
            value={peso}
            onChange={(e) => setPeso(e.target.value)}
            className={campoCls}
          />
        </Campo>
      </div>
      <p className="text-sm text-stone-500">Os leitões formam um lote novo de creche.</p>
      <MensagemErro texto={erro} />
      <BotaoPrimario carregando={desmamar.isPending} textoCarregando="Desmamando…">
        Registrar desmame
      </BotaoPrimario>
    </form>
  );
}
