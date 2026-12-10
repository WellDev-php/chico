import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

// Folha que sobe do rodapé (padrão dos formulários no celular).
export function Sheet({
  titulo,
  onClose,
  children
}: {
  titulo: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal
      aria-label={titulo}
    >
      <button aria-label="Fechar" onClick={onClose} className="absolute inset-0 bg-stone-950/55" />
      <div className="relative z-10 max-h-[88vh] w-full max-w-105 overflow-y-auto rounded-t-2xl bg-stone-50 px-5 pb-8 pt-3">
        <div aria-hidden className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-stone-300" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-condensed text-2xl font-bold text-stone-900">{titulo}</h2>
          <button
            aria-label="Fechar"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full active:bg-stone-200"
          >
            <X size={22} className="text-stone-500" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const campoCls =
  "w-full rounded-lg border border-stone-300 bg-white px-4 py-3 text-base text-stone-900 focus:border-pasto-600 focus:outline-none focus:ring-2 focus:ring-pasto-600/30";

export function Campo({
  rotulo,
  dica,
  children
}: {
  rotulo: string;
  dica?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold text-stone-700">{rotulo}</span>
      {children}
      {dica && <span className="mt-1 block text-sm text-stone-500">{dica}</span>}
    </label>
  );
}

export function BotaoPrimario({
  carregando,
  textoCarregando,
  children
}: {
  carregando: boolean;
  textoCarregando: string;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={carregando}
      className="w-full rounded-xl bg-pasto-800 py-4 text-lg font-semibold text-white active:scale-98 disabled:opacity-60"
    >
      {carregando ? textoCarregando : children}
    </button>
  );
}

export function MensagemErro({ texto }: { texto: string | null }) {
  if (!texto) return null;
  return (
    <p
      role="alert"
      className="rounded-lg bg-celeiro-claro px-3 py-2 text-sm font-medium text-celeiro"
    >
      {texto}
    </p>
  );
}
