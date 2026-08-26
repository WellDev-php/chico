import { api } from "@/shared/lib/apiClient";
import type { Lote, NovoLoteInput } from "@/types/api";

export const lotesApi = {
  listar: () => api.get<Lote[]>("/lotes"),
  buscar: (id: string) => api.get<Lote>(`/lotes/${id}`),
  criar: (input: NovoLoteInput) => api.post<Lote>("/lotes", input),
  movimentacoes: (id: string) => api.get<unknown[]>(`/lotes/${id}/movimentacoes`),
  linhagem: (id: string) => api.get<unknown>(`/lotes/${id}/linhagem`)
};
