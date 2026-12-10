import { useState, type FormEvent } from "react";
import { useCriarLote } from "../hooks/useLotes";
import { ApiError } from "@/shared/lib/apiClient";
import { BotaoPrimario, Campo, MensagemErro, Sheet, campoCls } from "@/shared/components/Sheet";
import { ROTULO_FASE } from "@/shared/lib/rotulos";
import type { FaseProdutiva, OrigemAnimal } from "@/types/api";

const ORIGENS: { value: OrigemAnimal; label: string }[] = [
  { value: "nascimento", label: "Nascidos na granja" },
  { value: "compra", label: "Compra" },
  { value: "transferencia", label: "Vindos de outro lote" },
  { value: "outro", label: "Outra" }
];

const INITIAL_FORM = {
  codigo: "",
  nome: "",
  fase: "" as FaseProdutiva | "",
  origem: "" as OrigemAnimal | "",
  quantidadeInicial: ""
};

export function CreateLoteModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState<string | null>(null);
  const criarLote = useCriarLote();

  if (!open) return null;

  function handleClose() {
    setForm(INITIAL_FORM);
    setError(null);
    criarLote.reset();
    onClose();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.fase || !form.origem) {
      setError("Escolha a fase e a origem dos animais.");
      return;
    }
    try {
      await criarLote.mutateAsync({
        codigo: form.codigo.trim() || undefined,
        nome: form.nome.trim(),
        fase: form.fase,
        origem: form.origem,
        quantidadeInicial: Number(form.quantidadeInicial)
      });
      handleClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Não foi possível criar o lote. Verifique a conexão."
      );
    }
  }

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Sheet titulo="Novo lote" onClose={handleClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Campo rotulo="Nome do lote">
          <input
            required
            value={form.nome}
            onChange={set("nome")}
            placeholder="Ex.: Creche — desmame de dezembro"
            className={campoCls}
          />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Fase">
            <select required value={form.fase} onChange={set("fase")} className={campoCls}>
              <option value="" disabled>
                Selecione
              </option>
              {(Object.keys(ROTULO_FASE) as FaseProdutiva[]).map((f) => (
                <option key={f} value={f}>
                  {ROTULO_FASE[f]}
                </option>
              ))}
            </select>
          </Campo>
          <Campo rotulo="Animais">
            <input
              required
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={form.quantidadeInicial}
              onChange={set("quantidadeInicial")}
              className={campoCls}
            />
          </Campo>
        </div>
        <Campo rotulo="Origem dos animais">
          <select required value={form.origem} onChange={set("origem")} className={campoCls}>
            <option value="" disabled>
              Selecione
            </option>
            {ORIGENS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Campo>
        <Campo
          rotulo="Código do brinco (opcional)"
          dica="Em branco, o CHICO gera pela fase: T-005, C-013…"
        >
          <input
            value={form.codigo}
            onChange={set("codigo")}
            autoCapitalize="characters"
            className={`${campoCls} uppercase placeholder:normal-case`}
          />
        </Campo>
        <MensagemErro texto={error} />
        <BotaoPrimario carregando={criarLote.isPending} textoCarregando="Criando…">
          Criar lote
        </BotaoPrimario>
      </form>
    </Sheet>
  );
}
