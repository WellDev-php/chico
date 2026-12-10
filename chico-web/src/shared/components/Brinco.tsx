// Brinco de orelha: a identificação real dos animais na granja.
// Usado como "etiqueta" visual dos códigos de lote e baia.
interface BrincoProps {
  codigo: string;
  tamanho?: "p" | "m" | "g";
  className?: string;
}

const DIMENSOES = {
  p: { w: 46, h: 52, fonte: 15 },
  m: { w: 58, h: 64, fonte: 18 },
  g: { w: 96, h: 108, fonte: 30 }
};

export function Brinco({ codigo, tamanho = "m", className = "" }: BrincoProps) {
  const { w, h, fonte } = DIMENSOES[tamanho];
  // Códigos longos (ex.: RP-001) encolhem um pouco para caber no brinco.
  const tamanhoFonte = codigo.length > 5 ? fonte * 0.82 : fonte;

  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 58 64"
      role="img"
      aria-label={`Código ${codigo}`}
      className={`shrink-0 ${className}`}
    >
      {/* Haste + corpo do brinco, com o furo de fixação */}
      <path
        d="M22 2h14a6 6 0 0 1 6 6v6c0 2 1 3 3 4l7 4a6 6 0 0 1 3 5v29a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6V27a6 6 0 0 1 3-5l7-4c2-1 3-2 3-4V8a6 6 0 0 1 6-6z"
        fill="var(--color-brinco)"
        stroke="var(--color-brinco-escuro)"
        strokeWidth="1.5"
      />
      <circle
        cx="29"
        cy="10"
        r="3.2"
        fill="var(--color-stone-50)"
        stroke="var(--color-brinco-escuro)"
        strokeWidth="1.2"
      />
      <text
        x="29"
        y="44"
        textAnchor="middle"
        dominantBaseline="middle"
        fontFamily="var(--font-condensed)"
        fontWeight="700"
        fontSize={tamanhoFonte * (58 / w)}
        fill="var(--color-stone-900)"
      >
        {codigo}
      </text>
    </svg>
  );
}
