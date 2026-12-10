import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { ApiError } from "@/shared/lib/apiClient";
import { CabecalhoGranja } from "@/shared/components/CabecalhoGranja";
import { BotaoVisitante } from "@/shared/components/BotaoVisitante";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? "/app";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Falha ao entrar. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-105 flex-col bg-stone-50">
      <CabecalhoGranja
        titulo="Entrar na granja"
        subtitulo="Baias, lotes e manejo, direto do galpão."
      />

      <div className="flex-1 px-6 pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-stone-700">E-mail</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3.5 text-base focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-stone-700">Senha</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3.5 text-base focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </label>

          {error && <p className="text-sm font-medium text-celeiro">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-pasto-800 py-4 text-lg font-semibold text-white active:scale-98 disabled:opacity-60"
          >
            {submitting ? "Entrando…" : "Entrar"}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3 text-sm text-stone-400">
          <span className="h-px flex-1 bg-stone-300" />
          ou
          <span className="h-px flex-1 bg-stone-300" />
        </div>
        <BotaoVisitante className="w-full rounded-xl border-2 border-pasto-700 bg-white py-3.5 text-lg font-semibold text-pasto-800 active:scale-98" />
        <p className="mt-6 text-center text-stone-500">
          Primeira vez aqui?{" "}
          <Link to="/signup" className="font-semibold text-pasto-700 underline underline-offset-2">
            Criar conta da granja
          </Link>
        </p>
      </div>
    </div>
  );
}
