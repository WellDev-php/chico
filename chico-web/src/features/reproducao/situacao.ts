import type { MatrizNaLista } from "@/types/api";

// Texto curto da situação reprodutiva, como se fala no galpão de gestação.
export function situacaoDaMatriz(m: MatrizNaLista): {
  titulo: string;
  detalhe: string;
  alerta: boolean;
} {
  if (m.status !== "ativa") {
    return {
      titulo: m.status === "morta" ? "Morta" : "Descartada",
      detalhe: m.motivoSaida ?? "",
      alerta: false
    };
  }
  const g = m.gestacao;
  if (!g) return { titulo: "Vazia", detalhe: "Aguardando cobertura", alerta: false };
  if (g.status === "em_andamento") {
    return {
      titulo: `Coberta há ${g.diasDeGestacao} ${g.diasDeGestacao === 1 ? "dia" : "dias"}`,
      detalhe: g.diasDeGestacao >= 21 ? "Pronta para o diagnóstico" : "Aguardando diagnóstico",
      alerta: g.diasDeGestacao >= 28
    };
  }
  const parto =
    g.diasParaParto < 0
      ? `parto atrasado ${-g.diasParaParto} ${g.diasParaParto === -1 ? "dia" : "dias"}`
      : g.diasParaParto === 0
        ? "parto previsto para hoje"
        : `parto em ${g.diasParaParto} ${g.diasParaParto === 1 ? "dia" : "dias"}`;
  return {
    titulo: `Gestante, ${g.diasDeGestacao} dias`,
    detalhe: parto,
    alerta: g.diasParaParto <= 3
  };
}
