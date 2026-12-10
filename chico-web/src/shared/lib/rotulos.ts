import type { FaseProdutiva, FinalidadeBaia, StatusBaia } from "@/types/api";

// Rótulos de exibição (com acento) para os enums da API.
export const ROTULO_FASE: Record<FaseProdutiva, string> = {
  creche: "Creche",
  crescimento: "Crescimento",
  terminacao: "Terminação",
  reposicao: "Reposição",
  gestacao: "Gestação",
  maternidade: "Maternidade",
  reproducao: "Reprodução"
};

export const ROTULO_FINALIDADE: Record<FinalidadeBaia, string> = {
  ...ROTULO_FASE,
  quarentena: "Quarentena",
  enfermaria: "Enfermaria"
};

export const ROTULO_STATUS_BAIA: Record<StatusBaia, string> = {
  disponivel: "Disponível",
  ocupada: "Ocupada",
  em_limpeza: "Em limpeza",
  em_manutencao: "Em manutenção",
  interditada: "Interditada"
};

// Uma cor por fase, usada na barra do rebanho e nos marcadores de lote.
export const COR_FASE: Record<FaseProdutiva, string> = {
  maternidade: "#b8695a",
  creche: "#e0b03a",
  crescimento: "#86a85c",
  terminacao: "#2d5e3a",
  reposicao: "#6f8096",
  gestacao: "#9a7bb0",
  reproducao: "#a9845f"
};

export type CausaMorte =
  | "respiratoria"
  | "diarreia"
  | "esmagamento"
  | "refugo"
  | "morte_subita"
  | "prolapso"
  | "mordedura"
  | "outra";

export const ROTULO_CAUSA_MORTE: Record<CausaMorte, string> = {
  respiratoria: "Respiratória",
  diarreia: "Diarreia",
  esmagamento: "Esmagamento",
  refugo: "Refugo / baixo peso",
  morte_subita: "Morte súbita",
  prolapso: "Prolapso",
  mordedura: "Mordedura / caudofagia",
  outra: "Outra"
};
