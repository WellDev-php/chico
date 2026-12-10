import { api } from "@/shared/lib/apiClient";
import type { NovaVacinacaoInput, Vacinacao } from "@/types/api";

// Atenção: no backend as rotas de vacinação estão montadas em /vacinas
export const vacinacoesApi = {
  listar: () => api.get<Vacinacao[]>("/vacinas?status=ativa"),
  registrar: (input: NovaVacinacaoInput) => api.post<Vacinacao>("/vacinas", input),
  reforcosPendentes: () => api.get<Vacinacao[]>("/vacinas/reforcos-pendentes"),
  historicoLote: (loteId: string) => api.get<Vacinacao[]>(`/vacinas/lote/${loteId}/historico`)
};
