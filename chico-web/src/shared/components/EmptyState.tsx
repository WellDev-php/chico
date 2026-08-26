import { Plus } from "lucide-react";

interface EmptyStateProps {
  message: string;
  actionLabel: string;
  onCreate: () => void;
}

export function EmptyState({ message, actionLabel, onCreate }: EmptyStateProps) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm text-stone-400">{message}</p>
      <button
        type="button"
        aria-label={actionLabel}
        onClick={onCreate}
        className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-900 text-white shadow-lg transition active:scale-95"
      >
        <Plus size={36} />
      </button>
      <p className="text-sm font-semibold text-stone-500">
        Utilize o botão centralizado para criar o primeiro
      </p>
    </div>
  );
}
