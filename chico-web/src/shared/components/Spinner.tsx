export function Spinner({ label = "Carregando…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-stone-400">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-emerald-800" />
      <p className="text-sm">{label}</p>
    </div>
  );
}
