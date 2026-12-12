import { Github } from "lucide-react";
import { Brinco } from "@/shared/components/Brinco";
import { BotaoVisitante } from "@/shared/components/BotaoVisitante";

const GITHUB_URL = "https://github.com/welligton-cabral/chico";

// Amostra estática da planta do galpão, igual à tela de baias do app.
const AMOSTRA = [
  { codigo: "A-01", fase: "Maternidade", qtd: 11, cap: 12 },
  { codigo: "A-02", fase: "Maternidade", qtd: 12, cap: 12 },
  { codigo: "A-03", fase: "Creche", qtd: 26, cap: 30 },
  { codigo: "A-04", fase: "Creche", qtd: 0, cap: 30 },
  { codigo: "A-05", fase: "Terminação", qtd: 20, cap: 20 },
  { codigo: "A-06", fase: "Terminação", qtd: 17, cap: 20 }
];

export function HeroSection() {
  return (
    <section id="top" className="bg-pasto-900 text-white">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-14 sm:px-6 md:grid-cols-[1.1fr_1fr] lg:px-8 lg:pt-20">
        <div>
          <Brinco codigo="CHICO" tamanho="g" />
          <h1 className="mt-6 max-w-xl font-condensed text-5xl font-bold leading-[1.02] sm:text-6xl">
            Cada lote da granja, do alojamento ao abate.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-pasto-100">
            Baias, lotes, pesagens, vacinas e ração no celular de quem está no galpão. Cada
            movimentação fica registrada, e os dados de uma granja nunca se misturam com os de
            outra.
          </p>
          <div className="mt-9 flex flex-col items-start gap-3 sm:flex-row">
            <BotaoVisitante
              texto="Testar demonstração"
              className="w-full rounded-xl bg-brinco px-7 py-4 text-center text-lg font-semibold text-stone-900 transition hover:bg-[#f7d34f]"
            />
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl border border-pasto-400 px-7 py-4 text-lg font-semibold text-white transition hover:bg-pasto-800"
            >
              <Github size={20} />
              Ver código no GitHub
            </a>
          </div>
        </div>

        <figure className="rounded-xl bg-stone-50 p-5 text-stone-900 shadow-2xl">
          <figcaption className="mb-3 flex items-baseline justify-between">
            <span className="font-condensed text-2xl font-bold">Galpão A</span>
            <span className="text-sm text-stone-500">86 de 124 vagas ocupadas</span>
          </figcaption>
          <div className="rounded-lg border-2 border-stone-400 bg-stone-100 p-1.5">
            <div className="grid grid-cols-3 gap-1.5">
              {AMOSTRA.slice(0, 3).map((b) => (
                <BaiaAmostra key={b.codigo} {...b} />
              ))}
            </div>
            <p className="py-1.5 text-center text-xs text-stone-500">corredor</p>
            <div className="grid grid-cols-3 gap-1.5">
              {AMOSTRA.slice(3).map((b) => (
                <BaiaAmostra key={b.codigo} {...b} />
              ))}
            </div>
          </div>
        </figure>
      </div>
    </section>
  );
}

function BaiaAmostra({ codigo, fase, qtd, cap }: (typeof AMOSTRA)[number]) {
  const vazia = qtd === 0;
  const lotada = qtd >= cap;
  const borda = vazia
    ? "border-dashed border-stone-300 text-stone-400"
    : lotada
      ? "border-brinco-escuro"
      : "border-pasto-300";
  return (
    <div className={`relative overflow-hidden rounded-md border-2 bg-white p-2.5 ${borda}`}>
      <p className="font-condensed text-lg font-bold leading-none">{codigo}</p>
      <p className="mt-0.5 text-xs">{fase}</p>
      <p className="mt-1 font-condensed text-xl font-bold leading-none">
        {qtd}
        <span className="text-sm text-stone-400">/{cap}</span>
      </p>
      {!vazia && (
        <span
          aria-hidden
          className={`absolute inset-x-0 bottom-0 ${lotada ? "bg-brinco" : "bg-pasto-200"}`}
          style={{ height: `${(qtd / cap) * 14}px` }}
        />
      )}
    </div>
  );
}
