import { api } from "@/shared/lib/apiClient";
import type { Vacinacao } from "@/types/api";

// Atenção: no backend as rotas de vacinação estão montadas em /vacinas
export const vacinacoesApi = {
  listar: () => api.get<Vacinacao[]>("/vacinas"),
  reforcosPendentes: () => api.get<Vacinacao[]>("/vacinas/reforcos-pendentes"),
  historicoLote: (loteId: string) => api.get<Vacinacao[]>(`/vacinas/lote/${loteId}/historico`)
};
