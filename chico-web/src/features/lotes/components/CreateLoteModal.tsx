import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { useCriarLote } from "../hooks/useLotes";
import { ApiError } from "@/shared/lib/apiClient";
import type { FaseProdutiva, OrigemAnimal } from "@/types/api";

const inputCls =
  "w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-emerald-700";

const FASES: { value: FaseProdutiva; label: string }[] = [
  { value: "creche", label: "Creche" },
  { value: "crescimento", label: "Crescimento" },
  { value: "terminacao", label: "Terminação" },
  { value: "reposicao", label: "Reposição" },
  { value: "gestacao", label: "Gestação" },
  { value: "maternidade", label: "Maternidade" },
  { value: "reproducao", label: "Reprodução" }
];

const ORIGENS: { value: OrigemAnimal; label: string }[] = [
  { value: "nascimento", label: "Nascimento" },
  { value: "compra", label: "Compra" },
  { value: "transferencia", label: "Transferência" },
  { value: "outro", label: "Outro" }
];

const INITIAL_FORM = {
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

    if (!form.nome || !form.fase || !form.origem || !form.quantidadeInicial) {
      setError("Preencha todos os campos obrigatórios.");
      return;
    }

    try {
      await criarLote.mutateAsync({
        nome: form.nome,
        fase: form.fase,
        origem: form.origem,
        quantidadeInicial: Number(form.quantidadeInicial)
      });
      handleClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Falha ao criar o lote. Tente novamente.");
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
          <h2 className="text-lg font-extrabold text-stone-900">Novo lote</h2>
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
            <span className="mb-1.5 block text-sm font-semibold text-stone-700">Nome do lote</span>
            <input
              required
              value={form.nome}
              onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
              className={inputCls}
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-stone-700">Fase produtiva</span>
            <select
              required
              value={form.fase}
              onChange={(e) => setForm((f) => ({ ...f, fase: e.target.value as FaseProdutiva }))}
              className={inputCls}
            >
              <option value="" disabled>
                Selecione
              </option>
              {FASES.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-stone-700">Origem dos animais</span>
            <select
              required
              value={form.origem}
              onChange={(e) => setForm((f) => ({ ...f, origem: e.target.value as OrigemAnimal }))}
              className={inputCls}
            >
              <option value="" disabled>
                Selecione
              </option>
              {ORIGENS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-stone-700">Quantidade inicial</span>
            <input
              required
              type="number"
              min={0}
              inputMode="numeric"
              value={form.quantidadeInicial}
              onChange={(e) => setForm((f) => ({ ...f, quantidadeInicial: e.target.value }))}
              className={inputCls}
            />
          </label>

          {error && <p className="text-sm font-medium text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={criarLote.isPending}
            className="w-full rounded-xl bg-emerald-900 py-4 text-base font-bold text-white active:scale-98 disabled:opacity-60"
          >
            {criarLote.isPending ? "Criando…" : "Criar lote"}
          </button>
        </form>
      </div>
    </div>
  );
}
