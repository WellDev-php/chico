import { api } from "@/shared/lib/apiClient";
import type { NovaPesagemInput, Pesagem } from "@/types/api";

export const pesagensApi = {
  listar: () => api.get<Pesagem[]>("/pesagens?status=ativa"),
  registrar: (input: NovaPesagemInput) => api.post<Pesagem>("/pesagens", input),
  historicoLote: (loteId: string) => api.get<unknown>(`/pesagens/lote/${loteId}/historico`)
};
