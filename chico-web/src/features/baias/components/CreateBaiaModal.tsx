import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { useCriarBaia } from "../hooks/useBaias";
import { ApiError } from "@/shared/lib/apiClient";
import type { FinalidadeBaia } from "@/types/api";

const inputCls =
  "w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-emerald-700";

const FINALIDADES: { value: FinalidadeBaia; label: string }[] = [
  { value: "maternidade", label: "Maternidade" },
  { value: "creche", label: "Creche" },
  { value: "crescimento", label: "Crescimento" },
  { value: "terminacao", label: "Terminação" },
  { value: "gestacao", label: "Gestação" },
  { value: "reproducao", label: "Reprodução" },
  { value: "quarentena", label: "Quarentena" },
  { value: "enfermaria", label: "Enfermaria" },
  { value: "reposicao", label: "Reposição" }
];

const INITIAL_FORM = {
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

    if (!form.nome || !form.finalidade || !form.capacidadeMaxima) {
      setError("Preencha todos os campos obrigatórios.");
      return;
    }

    try {
      await criarBaia.mutateAsync({
        nome: form.nome,
        finalidade: form.finalidade,
        capacidadeMaxima: Number(form.capacidadeMaxima)
      });
      handleClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Falha ao criar a baia. Tente novamente.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        aria-label="Fechar"
        onClick={handleClose}
        className="absolute inset-0 bg-stone-900/50"
      />

      <div className="relative z-10 max-h-[85vh] w-full max-w-105 overflow-y-auto rounded-t-3xl bg-stone-50 p-6 pb-8">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-stone-900">Nova baia</h2>
          <button
            aria-label="Fechar"
            onClick={handleClose}
            className="flex h-10 w-10 items-center justify-center rounded-full active:bg-stone-200"
          >
            <X size={20} className="text-stone-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-stone-700">Nome da baia</span>
            <input
              required
              value={form.nome}
              onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
              className={inputCls}
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-stone-700">Finalidade</span>
            <select
              required
              value={form.finalidade}
              onChange={(e) => setForm((f) => ({ ...f, finalidade: e.target.value as FinalidadeBaia }))}
              className={inputCls}
            >
              <option value="" disabled>
                Selecione
              </option>
              {FINALIDADES.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-stone-700">Capacidade máxima</span>
            <input
              required
              type="number"
              min={1}
              inputMode="numeric"
              value={form.capacidadeMaxima}
              onChange={(e) => setForm((f) => ({ ...f, capacidadeMaxima: e.target.value }))}
              className={inputCls}
            />
          </label>

          {error && <p className="text-sm font-medium text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={criarBaia.isPending}
            className="w-full rounded-xl bg-emerald-900 py-4 text-base font-bold text-white active:scale-98 disabled:opacity-60"
          >
            {criarBaia.isPending ? "Criando…" : "Criar baia"}
          </button>
        </form>
      </div>
    </div>
  );
}
