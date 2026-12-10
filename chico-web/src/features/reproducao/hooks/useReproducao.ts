import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { reproducaoApi } from "../api/reproducao.api";

export const reproducaoKeys = {
  all: ["reproducao"] as const,
  matrizes: ["reproducao", "matrizes"] as const,
  matriz: (id: string) => ["reproducao", "matrizes", id] as const,
  previstos: (dias: number) => ["reproducao", "previstos", dias] as const
};

export const useMatrizes = () =>
  useQuery({ queryKey: reproducaoKeys.matrizes, queryFn: reproducaoApi.matrizes });

export const useMatriz = (id: string) =>
  useQuery({ queryKey: reproducaoKeys.matriz(id), queryFn: () => reproducaoApi.matriz(id) });

export const usePartosPrevistos = (dias = 7) =>
  useQuery({
    queryKey: reproducaoKeys.previstos(dias),
    queryFn: () => reproducaoApi.partosPrevistos(dias)
  });

// Toda ação reprodutiva atualiza matrizes, previsões e (parto/desmame) lotes e manejo.
function useAcao<T>(fn: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reproducaoKeys.all });
      queryClient.invalidateQueries({ queryKey: ["lotes"] });
      queryClient.invalidateQueries({ queryKey: ["partos"] });
    }
  });
}

export const useCadastrarMatriz = () => useAcao(reproducaoApi.cadastrarMatriz);

export const useCobertura = (id: string) =>
  useAcao((input: Parameters<typeof reproducaoApi.cobertura>[1]) =>
    reproducaoApi.cobertura(id, input)
  );

export const useDiagnostico = () =>
  useAcao((input: { gestacaoId: string; resultado: "positivo" | "negativo" | "aborto" }) =>
    reproducaoApi.diagnostico(input.gestacaoId, input.resultado)
  );

export const useSaidaMatriz = (id: string) =>
  useAcao((input: { tipo: "descartada" | "morta"; motivo?: string }) =>
    reproducaoApi.saida(id, input)
  );

export const useDesmame = () => useAcao(reproducaoApi.desmame);
