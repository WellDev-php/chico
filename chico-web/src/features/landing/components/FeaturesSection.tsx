// O que o CHICO controla, na língua de quem trabalha na granja.
const RECURSOS = [
  {
    titulo: "Baias e galpões",
    texto:
      "A planta de cada galpão mostra quantos animais estão em cada baia, quais estão lotadas e quais estão em limpeza ou manutenção."
  },
  {
    titulo: "Lotes com brinco",
    texto:
      "Cada lote tem código próprio e um livro de efetivo: entradas, mortes, vendas, abates e transferências, com o saldo depois de cada uma."
  },
  {
    titulo: "Pesagem e ganho de peso",
    texto:
      "Registre o peso total da balança e o CHICO calcula o peso médio e o ganho médio diário (GMD) entre uma pesagem e outra."
  },
  {
    titulo: "Vacinas, ração e partos",
    texto:
      "Reforços de vacina aparecem no início com o prazo. Ração fornecida, sobras e leitegadas ficam registradas sem apagar o histórico."
  }
];

export function FeaturesSection() {
  return (
    <section id="recursos" className="bg-stone-50 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <h2 className="max-w-2xl font-condensed text-4xl font-bold text-stone-900 sm:text-5xl">
          O dia a dia da granja, registrado no galpão
        </h2>
        <dl className="mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2">
          {RECURSOS.map((r) => (
            <div key={r.titulo} className="border-t-4 border-pasto-700 pt-4">
              <dt className="font-condensed text-2xl font-bold text-stone-900">{r.titulo}</dt>
              <dd className="mt-2 max-w-prose text-lg leading-relaxed text-stone-600">{r.texto}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
