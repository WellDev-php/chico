import { api } from "@/shared/lib/apiClient";
import type {
  Fornecimento,
  NovoFornecimentoInput,
  NovoPartoInput,
  Parto,
  Racao
} from "@/types/api";

export const racoesApi = {
  listar: () => api.get<Racao[]>("/racoes"),
  cadastrar: (input: { nome: string }) => api.post<Racao>("/racoes", input)
};

export const fornecimentosApi = {
  listar: () => api.get<Fornecimento[]>("/fornecimentos?status=ativa"),
  registrar: (input: NovoFornecimentoInput) => api.post<Fornecimento>("/fornecimentos", input)
};

export const partosApi = {
  listar: () => api.get<Parto[]>("/partos?status=ativa"),
  registrar: (input: NovoPartoInput) => api.post<Parto>("/partos", input)
};
