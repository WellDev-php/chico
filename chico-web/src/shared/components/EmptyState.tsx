import { Plus } from "lucide-react";

interface EmptyStateProps {
  titulo: string;
  descricao: string;
  actionLabel: string;
  onCreate: () => void;
}

export function EmptyState({ titulo, descricao, actionLabel, onCreate }: EmptyStateProps) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-8 text-center">
      {/* Cerca de pasto: três mourões e dois arames, sem nada dentro ainda */}
      <svg width="132" height="56" viewBox="0 0 132 56" aria-hidden className="mb-6">
        <g stroke="var(--color-stone-300)" strokeWidth="3" strokeLinecap="round">
          <line x1="4" y1="20" x2="128" y2="20" />
          <line x1="4" y1="36" x2="128" y2="36" />
        </g>
        <g fill="var(--color-stone-400)">
          <rect x="10" y="8" width="8" height="46" rx="2" />
          <rect x="62" y="8" width="8" height="46" rx="2" />
          <rect x="114" y="8" width="8" height="46" rx="2" />
        </g>
      </svg>
      <h2 className="font-condensed text-2xl font-bold text-stone-800">{titulo}</h2>
      <p className="mt-1.5 max-w-64 text-stone-500">{descricao}</p>
      <button
        type="button"
        onClick={onCreate}
        className="mt-6 flex items-center gap-2 rounded-xl bg-pasto-800 px-5 py-3.5 font-semibold text-white active:scale-95"
      >
        <Plus size={20} />
        {actionLabel}
      </button>
    </div>
  );
}
