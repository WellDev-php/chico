import type { LucideIcon } from "lucide-react";
import { Building2, LayoutGrid, GitBranch, Stethoscope } from "lucide-react";

interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
}

const FEATURES: Feature[] = [
  {
    icon: Building2,
    title: "Gestão Multi-Tenant de Granja",
    description:
      "Cada granja é um tenant isolado (farmId), com dados, usuários e permissões que nunca se cruzam, mesmo compartilhando a mesma base."
  },
  {
    icon: LayoutGrid,
    title: "Controle de Baias e Ocupação Atômica",
    description:
      "Cadastro, capacidade e status operacional das baias, com alojamento e liberação via operações atômicas que eliminam condições de corrida."
  },
  {
    icon: GitBranch,
    title: "Ciclo de Vida dos Lotes",
    description:
      "Criação, movimentações, finalização e linhagem completa — origem e descendência de cada lote rastreadas de ponta a ponta."
  },
  {
    icon: Stethoscope,
    title: "Registro Sanitário e Nutricional",
    description:
      "Pesagens, vacinações com reforços e fornecimento de ração, com histórico auditável e sem exclusão física de registros."
  }
];

export function FeaturesSection() {
  return (
    <section id="recursos" className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-emerald-950 sm:text-4xl">
            Recursos e Funcionalidades
          </h2>
          <p className="mt-4 text-base text-stone-600 sm:text-lg">
            Tudo que a operação diária da granja precisa, em um só lugar.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="flex flex-col rounded-2xl border border-stone-200 bg-stone-50 p-6 transition hover:border-emerald-200 hover:bg-emerald-50/40"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-900 text-white">
                <Icon size={22} />
              </span>
              <h3 className="mt-5 text-lg font-bold text-emerald-950">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
