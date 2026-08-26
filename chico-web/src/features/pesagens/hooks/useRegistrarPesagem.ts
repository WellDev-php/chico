import { useMutation, useQueryClient } from "@tanstack/react-query";
import { pesagensApi } from "../api/pesagens.api";
import type { NovaPesagemInput } from "@/types/api";

/**
 * Padrão de mutation do projeto: executa o POST e invalida as queries
 * afetadas para o cache refletir o novo estado. Replique este formato
 * para fornecimentos, vacinações e partos.
 */
export function useRegistrarPesagem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NovaPesagemInput) => pesagensApi.registrar(input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["lotes"] });
      if (variables.lote) {
        queryClient.invalidateQueries({ queryKey: ["pesagens", "lote", variables.lote] });
      }
    }
  });
}
