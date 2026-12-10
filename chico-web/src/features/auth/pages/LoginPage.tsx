import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { ApiError } from "@/shared/lib/apiClient";
import { Brinco } from "@/shared/components/Brinco";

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
      <div className="bg-pasto-900 px-6 pb-8 pt-14 text-white">
        <Brinco codigo="CHICO" tamanho="g" />
        <h1 className="mt-5 font-condensed text-4xl font-bold">Entrar na granja</h1>
        <p className="mt-1 text-pasto-200">Baias, lotes e manejo, direto do galpão.</p>
      </div>
      {/* Cerca: separa o "pasto" do formulário */}
      <svg
        viewBox="0 0 420 18"
        preserveAspectRatio="none"
        className="h-4 w-full bg-pasto-900"
        aria-hidden
      >
        <rect width="420" height="18" fill="var(--color-stone-50)" />
        <line x1="0" y1="6" x2="420" y2="6" stroke="var(--color-stone-300)" strokeWidth="2" />
        {Array.from({ length: 11 }, (_, i) => (
          <rect key={i} x={i * 42 + 14} y="0" width="6" height="18" fill="var(--color-stone-400)" />
        ))}
      </svg>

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
