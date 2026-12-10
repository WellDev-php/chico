import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { lotesApi, type AcaoMovimentacao, type MovimentacaoInput } from "../api/lotes.api";

export const lotesKeys = {
  all: ["lotes"] as const,
  detail: (id: string) => ["lotes", id] as const
};

export function useLotes() {
  return useQuery({ queryKey: lotesKeys.all, queryFn: lotesApi.listar });
}

export function useCriarLote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: lotesApi.criar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: lotesKeys.all });
    }
  });
}

export function useLote(id: string) {
  return useQuery({
    queryKey: lotesKeys.detail(id),
    queryFn: () => lotesApi.buscar(id),
    enabled: Boolean(id)
  });
}

export function useMovimentacoes(id: string) {
  return useQuery({
    queryKey: [...lotesKeys.detail(id), "movimentacoes"],
    queryFn: () => lotesApi.movimentacoes(id)
  });
}

export function usePesagensDoLote(id: string) {
  return useQuery({
    queryKey: ["pesagens", "lote", id],
    queryFn: () => lotesApi.pesagens(id)
  });
}

export function useMovimentar(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ acao, input }: { acao: AcaoMovimentacao; input: MovimentacaoInput }) =>
      lotesApi.movimentar(id, acao, input),
    onSuccess: () => {
      // Transferência mexe em dois lotes: recarrega a lista inteira.
      queryClient.invalidateQueries({ queryKey: lotesKeys.all });
    }
  });
}
