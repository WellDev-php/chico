import { api } from "@/shared/lib/apiClient";
import type { Baia, NovaBaiaInput } from "@/types/api";

export const baiasApi = {
  listar: () => api.get<Baia[]>("/baias"),
  buscar: (id: string) => api.get<Baia & { indicadores: unknown }>(`/baias/${id}`),
  criar: (input: NovaBaiaInput) => api.post<Baia>("/baias", input),
  ocupacoes: (id: string) => api.get<unknown[]>(`/baias/${id}/ocupacoes`)
};
