import type { LucideIcon } from "lucide-react";
import { Atom, Server, Database, Smartphone, ShieldCheck } from "lucide-react";

interface StackItem {
  icon: LucideIcon;
  title: string;
  description: string;
}

const STACK: StackItem[] = [
  {
    icon: Atom,
    title: "React + TypeScript",
    description: "SPA moderna com Vite, tipagem estrita de ponta a ponta e componentes reutilizáveis."
  },
  {
    icon: Server,
    title: "Node.js + Express",
    description: "API REST stateless, autenticação JWT e regras de negócio isoladas por camada."
  },
  {
    icon: Database,
    title: "MongoDB",
    description: "Persistência via Mongoose, com operações atômicas para concorrência em campo."
  },
  {
    icon: Smartphone,
    title: "PWA + Capacitor Android",
    description: "Mesmo bundle web rodando instalável no navegador e empacotado nativamente para Android."
  },
  {
    icon: ShieldCheck,
    title: "Isolamento por FarmId",
    description: "Multi-tenant aplicado do middleware de autenticação até a camada de repositórios."
  }
];

export function ArchitectureSection() {
  return (
    <section id="arquitetura" className="bg-emerald-950 py-16 text-white sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-emerald-800 bg-emerald-900/60 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-emerald-200">
            Arquitetura
          </span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Stack moderna, pensada para o campo
          </h2>
          <p className="mt-4 text-base text-emerald-100/80 sm:text-lg">
            Um monorepo com API e frontend independentes, prontos para web, PWA offline e app
            nativo Android a partir da mesma base de código.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {STACK.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-2xl border border-emerald-800/60 bg-emerald-900/40 p-6"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-emerald-900">
                <Icon size={22} />
              </span>
              <h3 className="mt-5 text-lg font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-emerald-100/70">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
