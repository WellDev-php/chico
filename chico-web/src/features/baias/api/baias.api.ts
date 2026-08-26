import { api } from "@/shared/lib/apiClient";
import type { Baia } from "@/types/api";

export const baiasApi = {
  listar: () => api.get<Baia[]>("/baias"),
  buscar: (id: string) => api.get<Baia & { indicadores: unknown }>(`/baias/${id}`),
  ocupacoes: (id: string) => api.get<unknown[]>(`/baias/${id}/ocupacoes`)
};
