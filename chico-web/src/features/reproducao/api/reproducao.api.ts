import { api } from "@/shared/lib/apiClient";
import type {
  Gestacao,
  Lote,
  Matriz,
  MatrizDetalhe,
  MatrizNaLista,
  PartoPrevisto
} from "@/types/api";

export const reproducaoApi = {
  matrizes: () => api.get<MatrizNaLista[]>("/reproducao/matrizes"),
  matriz: (id: string) => api.get<MatrizDetalhe>(`/reproducao/matrizes/${id}`),
  cadastrarMatriz: (input: {
    identificacao: string;
    categoria?: "leitoa" | "matriz";
    raca?: string;
  }) => api.post<Matriz>("/reproducao/matrizes", input),
  saida: (id: string, input: { tipo: "descartada" | "morta"; motivo?: string }) =>
    api.patch<Matriz>(`/reproducao/matrizes/${id}/saida`, input),
  cobertura: (
    id: string,
    input: {
      data?: string;
      tipoCobertura: "natural" | "inseminacao";
      reprodutorIdentificacao?: string;
    }
  ) => api.post<Gestacao>(`/reproducao/matrizes/${id}/coberturas`, input),
  diagnostico: (gestacaoId: string, resultado: "positivo" | "negativo" | "aborto") =>
    api.patch<Gestacao>(`/reproducao/gestacoes/${gestacaoId}/diagnostico`, { resultado }),
  partosPrevistos: (dias = 7) =>
    api.get<PartoPrevisto[]>(`/reproducao/partos-previstos?dias=${dias}`),
  desmame: (input: { partoIds: string[]; quantidade: number; pesoMedio?: number; data?: string }) =>
    api.post<Lote>("/reproducao/desmames", input)
};
