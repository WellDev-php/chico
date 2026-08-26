import { Link } from "react-router-dom";
import { ArrowRight, Github, ShieldCheck } from "lucide-react";

const GITHUB_URL = "https://github.com/WellDev-php/chico";

export function HeroSection() {
  return (
    <section id="top" className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-emerald-100 via-stone-50 to-stone-50"
      />

      <div className="mx-auto flex max-w-6xl flex-col items-center px-4 pb-16 pt-14 text-center sm:px-6 sm:pb-24 sm:pt-20 lg:px-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
          <ShieldCheck size={14} />
          Multi-Tenant &middot; Open Source
        </span>

        <h1 className="mt-6 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-emerald-950 sm:text-5xl lg:text-6xl">
          Gestão e rastreabilidade completa para a sua suinocultura
        </h1>

        <p className="mt-6 max-w-2xl text-base leading-relaxed text-stone-600 sm:text-lg">
          O CHICO centraliza o controle de baias, lotes, pesagens, vacinações e ração da sua
          granja em um único sistema — do alojamento ao abate, com histórico auditável e
          isolamento total de dados por propriedade.
        </p>

        <div className="mt-10 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:gap-4">
          <Link
            to="/login"
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-900 px-7 py-4 text-base font-bold text-white transition hover:bg-emerald-800 active:scale-98"
          >
            Testar Demonstração
            <ArrowRight size={18} />
          </Link>

          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-7 py-4 text-base font-bold text-stone-800 transition hover:border-stone-400 active:scale-98"
          >
            <Github size={18} />
            Ver Código no GitHub
          </a>
        </div>
      </div>
    </section>
  );
}
