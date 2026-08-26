import { api } from "@/shared/lib/apiClient";
import type { NovaPesagemInput } from "@/types/api";

export const pesagensApi = {
  registrar: (input: NovaPesagemInput) => api.post<unknown>("/pesagens", input),
  historicoLote: (loteId: string) => api.get<unknown[]>(`/pesagens/lote/${loteId}/historico`)
};
