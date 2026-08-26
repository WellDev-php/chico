import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { useLotes } from "@/features/lotes/hooks/useLotes";
import { useRegistrarPesagem } from "@/features/pesagens/hooks/useRegistrarPesagem";
import { ApiError } from "@/shared/lib/apiClient";

const inputCls =
  "w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-emerald-700";

const INITIAL_FORM = { lote: "", peso: "" };

export function CreateManejoModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState<string | null>(null);
  const { data: lotes } = useLotes();
  const registrarPesagem = useRegistrarPesagem();

  if (!open) return null;

  function handleClose() {
    setForm(INITIAL_FORM);
    setError(null);
    registrarPesagem.reset();
    onClose();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!form.lote || !form.peso) {
      setError("Preencha todos os campos obrigatórios.");
      return;
    }

    try {
      await registrarPesagem.mutateAsync({ lote: form.lote, peso: Number(form.peso) });
      handleClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Falha ao registrar o manejo. Tente novamente.");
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
          <h2 className="text-lg font-extrabold text-stone-900">Registrar pesagem</h2>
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
            <span className="mb-1.5 block text-sm font-semibold text-stone-700">Lote</span>
            <select
              required
              value={form.lote}
              onChange={(e) => setForm((f) => ({ ...f, lote: e.target.value }))}
              className={inputCls}
            >
              <option value="" disabled>
                Selecione
              </option>
              {lotes?.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.codigo} — {l.nome}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-stone-700">Peso (kg)</span>
            <input
              required
              type="number"
              min={0}
              step="0.1"
              inputMode="decimal"
              value={form.peso}
              onChange={(e) => setForm((f) => ({ ...f, peso: e.target.value }))}
              className={inputCls}
            />
          </label>

          {error && <p className="text-sm font-medium text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={registrarPesagem.isPending}
            className="w-full rounded-xl bg-emerald-900 py-4 text-base font-bold text-white active:scale-98 disabled:opacity-60"
          >
            {registrarPesagem.isPending ? "Registrando…" : "Registrar manejo"}
          </button>
        </form>
      </div>
    </div>
  );
}
