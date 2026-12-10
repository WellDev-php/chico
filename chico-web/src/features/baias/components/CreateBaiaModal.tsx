import { useState, type FormEvent } from "react";
import { useCriarBaia } from "../hooks/useBaias";
import { ApiError } from "@/shared/lib/apiClient";
import { BotaoPrimario, Campo, MensagemErro, Sheet, campoCls } from "@/shared/components/Sheet";
import { ROTULO_FINALIDADE } from "@/shared/lib/rotulos";
import type { FinalidadeBaia } from "@/types/api";

const INITIAL_FORM = {
  codigo: "",
  nome: "",
  finalidade: "" as FinalidadeBaia | "",
  capacidadeMaxima: ""
};

export function CreateBaiaModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState<string | null>(null);
  const criarBaia = useCriarBaia();

  if (!open) return null;

  function handleClose() {
    setForm(INITIAL_FORM);
    setError(null);
    criarBaia.reset();
    onClose();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.finalidade) {
      setError("Escolha a finalidade da baia.");
      return;
    }
    try {
      await criarBaia.mutateAsync({
        codigo: form.codigo.trim() || undefined,
        nome: form.nome.trim(),
        finalidade: form.finalidade,
        capacidadeMaxima: Number(form.capacidadeMaxima)
      });
      handleClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Não foi possível criar a baia. Verifique a conexão."
      );
    }
  }

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Sheet titulo="Nova baia" onClose={handleClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Campo
          rotulo="Código"
          dica="Comece pela letra do galpão (A-07, B-12) para a baia aparecer no galpão certo da planta."
        >
          <input
            value={form.codigo}
            onChange={set("codigo")}
            placeholder="Ex.: A-07"
            autoCapitalize="characters"
            className={`${campoCls} uppercase placeholder:normal-case`}
          />
        </Campo>
        <Campo rotulo="Nome da baia">
          <input
            required
            value={form.nome}
            onChange={set("nome")}
            placeholder="Ex.: Creche 3, lado do corredor"
            className={campoCls}
          />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Finalidade">
            <select
              required
              value={form.finalidade}
              onChange={set("finalidade")}
              className={campoCls}
            >
              <option value="" disabled>
                Selecione
              </option>
              {(Object.keys(ROTULO_FINALIDADE) as FinalidadeBaia[]).map((f) => (
                <option key={f} value={f}>
                  {ROTULO_FINALIDADE[f]}
                </option>
              ))}
            </select>
          </Campo>
          <Campo rotulo="Capacidade">
            <input
              required
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={form.capacidadeMaxima}
              onChange={set("capacidadeMaxima")}
              className={campoCls}
            />
          </Campo>
        </div>
        <MensagemErro texto={error} />
        <BotaoPrimario carregando={criarBaia.isPending} textoCarregando="Criando…">
          Criar baia
        </BotaoPrimario>
      </form>
    </Sheet>
  );
}
