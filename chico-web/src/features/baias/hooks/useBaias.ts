import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { baiasApi } from "../api/baias.api";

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
