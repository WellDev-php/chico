import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { lotesApi } from "../api/lotes.api";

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
