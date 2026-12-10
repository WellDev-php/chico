import { api } from "@/shared/lib/apiClient";
import type { Baia, NovaBaiaInput, Ocupacao } from "@/types/api";

export type AcaoStatusBaia = "limpeza" | "manutencao" | "interditar" | "liberar";

export const baiasApi = {
  listar: () => api.get<Baia[]>("/baias"),
  buscar: (id: string) => api.get<Baia>(`/baias/${id}`),
  criar: (input: NovaBaiaInput) => api.post<Baia>("/baias", input),
  ocupacoes: (id: string) => api.get<Ocupacao[]>(`/baias/${id}/ocupacoes`),
  alojar: (id: string, input: { loteId: string; quantidade: number }) =>
    api.post<unknown>(`/baias/${id}/ocupacoes`, input),
  encerrar: (
    id: string,
    ocupacaoId: string,
    input: { politicaPosSaida: "em_limpeza" | "disponivel" }
  ) => api.patch<unknown>(`/baias/${id}/ocupacoes/${ocupacaoId}/encerrar`, input),
  mudarStatus: (id: string, acao: AcaoStatusBaia, motivo?: string) =>
    api.patch<Baia>(`/baias/${id}/${acao}`, motivo ? { motivo } : {})
};
