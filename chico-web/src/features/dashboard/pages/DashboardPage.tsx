import { Bell, ChevronRight } from "lucide-react";
import { useBaias } from "@/features/baias/hooks/useBaias";
import { useLotes } from "@/features/lotes/hooks/useLotes";
import { useReforcosPendentes } from "@/features/vacinacoes/hooks/useReforcosPendentes";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Spinner } from "@/shared/components/Spinner";

export function DashboardPage() {
  const { user } = useAuth();
  const baias = useBaias();
  const lotes = useLotes();
  const reforcos = useReforcosPendentes();

  if (baias.isPending || lotes.isPending) return <Spinner />;

  const totalCap = baias.data?.reduce((s, b) => s + b.capacidadeMaxima, 0) ?? 0;
  const totalOcc = baias.data?.reduce((s, b) => s + b.quantidadeAtual, 0) ?? 0;
  const lotesAtivos = lotes.data?.filter((l) => l.status === "ativo").length ?? 0;
  const pendentes = reforcos.data?.length ?? 0;

  return (
    <div className="space-y-4 p-4 pb-28">
      <div>
        <p className="text-sm text-stone-500">
          {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <h2 className="text-2xl font-extrabold tracking-tight text-stone-900">
          Olá, {user?.name.split(" ")[0]}
        </h2>
      </div>

      {pendentes > 0 && (
        <button className="flex w-full items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-left active:bg-amber-100">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400/30">
            <Bell size={22} className="text-amber-700" />
          </div>
          <div className="flex-1">
            <p className="font-bold text-amber-900">
              {pendentes} {pendentes === 1 ? "reforço pendente" : "reforços pendentes"}
            </p>
            <p className="text-sm text-amber-800/80">Toque para ver o calendário sanitário</p>
          </div>
          <ChevronRight size={20} className="text-amber-700" />
        </button>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-3xl font-extrabold tabular-nums text-stone-900">
            {totalOcc}
            <span className="text-lg font-semibold text-stone-400">/{totalCap}</span>
          </p>
          <p className="mt-0.5 text-sm text-stone-500">Ocupação das baias</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100">
            <div
              className="h-full rounded-full bg-emerald-700"
              style={{ width: totalCap ? `${(totalOcc / totalCap) * 100}%` : 0 }}
            />
          </div>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-3xl font-extrabold tabular-nums text-stone-900">{lotesAtivos}</p>
          <p className="mt-0.5 text-sm text-stone-500">Lotes ativos</p>
        </div>
      </div>
    </div>
  );
}
