import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { baiasApi, type AcaoStatusBaia } from "../api/baias.api";

export const baiasKeys = {
  all: ["baias"] as const,
  detail: (id: string) => ["baias", id] as const
};

export function useBaias() {
  return useQuery({ queryKey: baiasKeys.all, queryFn: baiasApi.listar });
}

export function useCriarBaia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: baiasApi.criar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: baiasKeys.all });
    }
  });
}

export function useBaia(id: string) {
  return useQuery({
    queryKey: baiasKeys.detail(id),
    queryFn: () => baiasApi.buscar(id),
    enabled: Boolean(id)
  });
}

export function useOcupacoes(id: string) {
  return useQuery({
    queryKey: [...baiasKeys.detail(id), "ocupacoes"],
    queryFn: () => baiasApi.ocupacoes(id)
  });
}

// Qualquer mudança na baia mexe na planta e, ao alojar/encerrar, nos lotes.
function useAcaoBaia<T>(fn: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: baiasKeys.all });
      queryClient.invalidateQueries({ queryKey: ["lotes"] });
    }
  });
}

export const useAlojar = (id: string) =>
  useAcaoBaia((input: { loteId: string; quantidade: number }) => baiasApi.alojar(id, input));

export const useEncerrarOcupacao = (id: string) =>
  useAcaoBaia((input: { ocupacaoId: string; politicaPosSaida: "em_limpeza" | "disponivel" }) =>
    baiasApi.encerrar(id, input.ocupacaoId, { politicaPosSaida: input.politicaPosSaida })
  );

export const useMudarStatusBaia = (id: string) =>
  useAcaoBaia((input: { acao: AcaoStatusBaia; motivo?: string }) =>
    baiasApi.mudarStatus(id, input.acao, input.motivo)
  );
