const GITHUB_URL = "https://github.com/welligton-cabral/chico";

const STACK = [
  {
    camada: "App",
    tecnologia: "React, TypeScript, Vite e Tailwind",
    nota: "PWA instalável e APK Android pelo Capacitor, com a mesma base de código."
  },
  {
    camada: "API",
    tecnologia: "Node.js e Express",
    nota: "Camadas routes, controllers, services e repositories, autenticação JWT e papéis (dono, gerente, operador)."
  },
  {
    camada: "Banco",
    tecnologia: "MongoDB com Mongoose",
    nota: "Ocupação de baia e efetivo de lote alterados com operações atômicas."
  },
  {
    camada: "Isolamento",
    tecnologia: "Multi-tenant por granja",
    nota: "Toda consulta é filtrada pela granja do usuário, do middleware ao repositório."
  },
  {
    camada: "Qualidade",
    tecnologia: "Testes e CI",
    nota: "Testes automatizados das regras de negócio rodando no GitHub Actions a cada push."
  }
];

export function ArchitectureSection() {
  return (
    <section id="arquitetura" className="bg-pasto-950 py-16 text-white sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 md:grid-cols-[1fr_2fr] lg:px-8">
        <div>
          <h2 className="font-condensed text-4xl font-bold sm:text-5xl">Por dentro do CHICO</h2>
          <p className="mt-4 text-lg leading-relaxed text-pasto-200">
            Projeto aberto, feito para funcionar no celular de quem está na granja.
          </p>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-block font-semibold text-brinco underline underline-offset-4"
          >
            Ver o código no GitHub
          </a>
        </div>
        <dl className="divide-y divide-pasto-800 border-y border-pasto-800">
          {STACK.map((s) => (
            <div key={s.camada} className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr]">
              <dt className="text-pasto-300">{s.camada}</dt>
              <dd>
                <p className="font-semibold">{s.tecnologia}</p>
                <p className="mt-0.5 text-pasto-200">{s.nota}</p>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
