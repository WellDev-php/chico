import { api } from "@/shared/lib/apiClient";
import type {
  IndicadoresLote,
  Lote,
  MortalidadeGranja,
  Movimentacao,
  NovoLoteInput
} from "@/types/api";
import type { CausaMorte } from "@/shared/lib/rotulos";

export type AcaoMovimentacao = "morte" | "venda" | "abate" | "entrada" | "transferencia";

export interface MovimentacaoInput {
  quantidade: number;
  causa?: CausaMorte;
  motivo?: string;
  loteDestinoId?: string;
}

export const lotesApi = {
  listar: () => api.get<Lote[]>("/lotes"),
  buscar: (id: string) => api.get<Lote>(`/lotes/${id}`),
  criar: (input: NovoLoteInput) => api.post<Lote>("/lotes", input),
  movimentacoes: (id: string) => api.get<Movimentacao[]>(`/lotes/${id}/movimentacoes`),
  movimentar: (id: string, acao: AcaoMovimentacao, input: MovimentacaoInput) =>
    api.post<unknown>(`/lotes/${id}/movimentacoes/${acao}`, input),
  linhagem: (id: string) => api.get<unknown>(`/lotes/${id}/linhagem`),
  indicadores: (id: string) => api.get<IndicadoresLote>(`/lotes/${id}/indicadores`),
  mortalidade: (dias = 30) =>
    api.get<MortalidadeGranja>(`/lotes/indicadores/mortalidade?dias=${dias}`)
};
