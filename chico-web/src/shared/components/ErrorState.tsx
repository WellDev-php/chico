import { ApiError } from "@/shared/lib/apiClient";

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  const msg =
    error instanceof ApiError ? error.message : "Não foi possível carregar. Verifique sua conexão.";
  return (
    <div className="flex flex-col items-center gap-3 py-16 px-6 text-center">
      <p className="text-sm text-stone-600">{msg}</p>
      {retry && (
        <button
          onClick={retry}
          className="rounded-xl bg-emerald-900 px-5 py-3 text-sm font-bold text-white active:scale-95"
        >
          Tentar de novo
        </button>
      )}
    </div>
  );
}
