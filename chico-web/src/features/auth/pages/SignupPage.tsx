import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { ApiError } from "@/shared/lib/apiClient";
import { CabecalhoGranja } from "@/shared/components/CabecalhoGranja";
import { BotaoPrimario, Campo, MensagemErro, campoCls } from "@/shared/components/Sheet";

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
      setError(
        err instanceof ApiError
          ? err.message
          : "Não foi possível criar a conta. Verifique a conexão."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-105 flex-col bg-stone-50">
      <CabecalhoGranja
        titulo="Cadastrar a granja"
        subtitulo="Você fica como dono da conta da granja."
      />
      <div className="flex-1 px-6 pb-10 pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Campo rotulo="Nome da granja">
            <input
              required
              value={form.farmName}
              onChange={set("farmName")}
              placeholder="Ex.: Sítio Boa Vista"
              className={campoCls}
            />
          </Campo>
          <Campo rotulo="Seu nome">
            <input
              required
              autoComplete="name"
              value={form.name}
              onChange={set("name")}
              className={campoCls}
            />
          </Campo>
          <Campo rotulo="E-mail">
            <input
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={set("email")}
              className={campoCls}
            />
          </Campo>
          <Campo rotulo="Senha" dica="Pelo menos 8 caracteres.">
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={form.password}
              onChange={set("password")}
              className={campoCls}
            />
          </Campo>
          <MensagemErro texto={error} />
          <BotaoPrimario carregando={submitting} textoCarregando="Criando conta…">
            Criar conta e entrar
          </BotaoPrimario>
        </form>
        <p className="mt-6 text-center text-stone-500">
          Já tem conta?{" "}
          <Link to="/login" className="font-semibold text-pasto-700 underline underline-offset-2">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  );
}
