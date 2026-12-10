import { Brinco } from "./Brinco";

// Topo das telas de entrada e cadastro: pasto, brinco e a cerca separando o formulário.
export function CabecalhoGranja({ titulo, subtitulo }: { titulo: string; subtitulo: string }) {
  return (
    <>
      <div className="bg-pasto-900 px-6 pb-8 pt-14 text-white">
        <Brinco codigo="CHICO" tamanho="g" />
        <h1 className="mt-5 font-condensed text-4xl font-bold">{titulo}</h1>
        <p className="mt-1 text-pasto-200">{subtitulo}</p>
      </div>
      <svg viewBox="0 0 420 18" preserveAspectRatio="none" className="h-4 w-full" aria-hidden>
        <rect width="420" height="18" fill="var(--color-stone-50)" />
        <line x1="0" y1="6" x2="420" y2="6" stroke="var(--color-stone-300)" strokeWidth="2" />
        {Array.from({ length: 11 }, (_, i) => (
          <rect key={i} x={i * 42 + 14} y="0" width="6" height="18" fill="var(--color-stone-400)" />
        ))}
      </svg>
    </>
  );
}
