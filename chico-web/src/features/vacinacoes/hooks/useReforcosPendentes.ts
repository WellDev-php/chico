import { useQuery } from "@tanstack/react-query";
import { vacinacoesApi } from "../api/vacinacoes.api";

export function useReforcosPendentes() {
  return useQuery({
    queryKey: ["vacinas", "reforcos-pendentes"],
    queryFn: vacinacoesApi.reforcosPendentes,
    // Alerta sanitário: mantém razoavelmente fresco sem marretar a API
    refetchInterval: 5 * 60 * 1000
  });
}
