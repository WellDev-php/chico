import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { ApiError } from "@/shared/lib/apiClient";

const inputCls =
  "w-full rounded-xl border border-stone-300 bg-white px-4 py-3.5 text-base focus:outline-none focus:ring-2 focus:ring-emerald-700";

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", email: "", password: "", farmName: "" });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signup(form);
      navigate("/app", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Falha ao criar a conta. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-105 flex-col justify-center px-6 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-emerald-950">Criar conta</h1>
        <p className="mt-1 text-stone-500">Cadastre você e a sua granja para começar.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-stone-700">Seu nome</span>
          <input required value={form.name} onChange={set("name")} className={inputCls} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-stone-700">Nome da granja</span>
          <input required value={form.farmName} onChange={set("farmName")} className={inputCls} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-stone-700">E-mail</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={set("email")}
            className={inputCls}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-stone-700">Senha</span>
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={form.password}
            onChange={set("password")}
            className={inputCls}
          />
        </label>

        {error && <p className="text-sm font-medium text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-emerald-900 py-4 text-base font-bold text-white active:scale-98 disabled:opacity-60"
        >
          {submitting ? "Criando…" : "Criar conta e entrar"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-stone-500">
        Já tem conta?{" "}
        <Link to="/login" className="font-bold text-emerald-800">
          Entrar
        </Link>
      </p>
    </div>
  );
}
