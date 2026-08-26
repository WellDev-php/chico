import { api } from "@/shared/lib/apiClient";
import type { Lote } from "@/types/api";

export const lotesApi = {
  listar: () => api.get<Lote[]>("/lotes"),
  buscar: (id: string) => api.get<Lote>(`/lotes/${id}`),
  movimentacoes: (id: string) => api.get<unknown[]>(`/lotes/${id}/movimentacoes`),
  linhagem: (id: string) => api.get<unknown>(`/lotes/${id}/linhagem`)
};
