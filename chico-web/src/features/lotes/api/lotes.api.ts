import { api } from "@/shared/lib/apiClient";
import type { Lote, Movimentacao, NovoLoteInput } from "@/types/api";

export type AcaoMovimentacao = "morte" | "venda" | "abate" | "entrada" | "transferencia";

export interface MovimentacaoInput {
  quantidade: number;
  motivo?: string;
  loteDestinoId?: string;
}

export interface HistoricoPesagens {
  historico: { _id: string; data: string; pesoMedio: number }[];
  evolucao: { dias: number; gmdKg: number | null }[];
}

export const lotesApi = {
  listar: () => api.get<Lote[]>("/lotes"),
  buscar: (id: string) => api.get<Lote>(`/lotes/${id}`),
  criar: (input: NovoLoteInput) => api.post<Lote>("/lotes", input),
  movimentacoes: (id: string) => api.get<Movimentacao[]>(`/lotes/${id}/movimentacoes`),
  movimentar: (id: string, acao: AcaoMovimentacao, input: MovimentacaoInput) =>
    api.post<unknown>(`/lotes/${id}/movimentacoes/${acao}`, input),
  pesagens: (id: string) => api.get<HistoricoPesagens>(`/pesagens/lote/${id}/historico`),
  linhagem: (id: string) => api.get<unknown>(`/lotes/${id}/linhagem`)
};
