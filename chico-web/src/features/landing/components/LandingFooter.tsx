import { Link } from "react-router-dom";
import { Github } from "lucide-react";

const GITHUB_URL = "https://github.com/WellDev-php/chico";

export function LandingFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-stone-200 bg-stone-50">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm">
            <span className="text-xl font-extrabold tracking-tight text-emerald-950">CHICO</span>
            <p className="mt-2 text-sm leading-relaxed text-stone-500">
              Sistema de gestão operacional para granjas de suinocultura, com rastreabilidade
              completa do ciclo produtivo.
            </p>
          </div>

          <div className="flex flex-col gap-2 text-sm">
            <span className="font-bold text-stone-700">Links úteis</span>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 text-stone-500 transition hover:text-emerald-900"
            >
              <Github size={16} />
              Repositório no GitHub
            </a>
            <Link to="/login" className="text-stone-500 transition hover:text-emerald-900">
              Acessar plataforma
            </Link>
            <Link to="/signup" className="text-stone-500 transition hover:text-emerald-900">
              Criar conta da granja
            </Link>
          </div>
        </div>

        <div className="mt-10 border-t border-stone-200 pt-6 text-center text-xs text-stone-400 sm:text-left">
          &copy; {year} CHICO. Desenvolvido para simplificar a gestão de granjas de suinocultura.
        </div>
      </div>
    </footer>
  );
}
