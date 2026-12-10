import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { pesagensApi } from "@/features/pesagens/api/pesagens.api";
import { vacinacoesApi } from "@/features/vacinacoes/api/vacinacoes.api";
import { fornecimentosApi, partosApi, racoesApi } from "../api/manejo.api";

export type TipoManejo = "pesagem" | "vacina" | "racao" | "parto";

export interface RegistroManejo {
  id: string;
  tipo: TipoManejo;
  data: string;
  loteId: string | null;
  titulo: string;
  detalhe: string;
}

const kg = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

// Junta pesagens, vacinas, ração e partos numa linha do tempo única.
export function useRegistrosManejo() {
  const [pesagens, vacinas, fornecimentos, partos] = useQueries({
    queries: [
      { queryKey: ["pesagens"], queryFn: pesagensApi.listar },
      { queryKey: ["vacinas"], queryFn: vacinacoesApi.listar },
      { queryKey: ["fornecimentos"], queryFn: fornecimentosApi.listar },
      { queryKey: ["partos"], queryFn: partosApi.listar }
    ]
  });

  const consultas = [pesagens, vacinas, fornecimentos, partos];
  const registros: RegistroManejo[] = [
    ...(pesagens.data ?? []).map((p) => ({
      id: p._id,
      tipo: "pesagem" as const,
      data: p.data,
      loteId: p.lote,
      titulo: `Pesagem: média de ${kg(p.pesoMedio)} kg`,
      detalhe: `${p.quantidadeAnimaisPesados} animais, ${kg(p.pesoTotal)} kg no total`
    })),
    ...(vacinas.data ?? []).map((v) => ({
      id: v._id,
      tipo: "vacina" as const,
      data: v.data,
      loteId: typeof v.lote === "object" && v.lote ? v.lote._id : (v.lote as string | null),
      titulo: `Vacina: ${v.vacina.nome}`,
      detalhe:
        v.reforco.necessario && v.reforco.dataPrevista
          ? `${v.quantidadeAnimais} animais, reforço em ${new Date(v.reforco.dataPrevista).toLocaleDateString("pt-BR")}`
          : `${v.quantidadeAnimais} animais`
    })),
    ...(fornecimentos.data ?? []).map((f) => ({
      id: f._id,
      tipo: "racao" as const,
      data: f.data,
      loteId: f.lote,
      titulo: `Ração: ${typeof f.racao === "object" ? f.racao.nome : "ração"}`,
      detalhe: `${kg(f.quantidadeFornecida)} ${f.unidadeMedida} fornecidos`
    })),
    ...(partos.data ?? []).map((p) => ({
      id: p._id,
      tipo: "parto" as const,
      data: p.inicio,
      loteId: p.lote,
      titulo: `Parto da matriz ${p.matrizIdentificacao ?? ""}`.trim(),
      detalhe: `${p.leitegada.nascidosVivos} nascidos vivos de ${p.leitegada.totalNascidos}`
    }))
  ].sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());

  return {
    registros,
    isPending: consultas.some((c) => c.isPending),
    isError: consultas.every((c) => c.isError),
    error: consultas.find((c) => c.error)?.error,
    refetch: () => consultas.forEach((c) => c.refetch())
  };
}

export function useRacoes() {
  return useQuery({ queryKey: ["racoes"], queryFn: racoesApi.listar });
}

// Padrão de mutation: registra e invalida o que mudou (lista de manejo e lotes).
function useRegistrar<T>(chave: string, fn: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [chave] });
      queryClient.invalidateQueries({ queryKey: ["lotes"] });
    }
  });
}

export const useRegistrarPesagem = () => useRegistrar("pesagens", pesagensApi.registrar);
export const useRegistrarVacina = () => useRegistrar("vacinas", vacinacoesApi.registrar);
export const useRegistrarFornecimento = () =>
  useRegistrar("fornecimentos", fornecimentosApi.registrar);
export const useRegistrarParto = () => useRegistrar("partos", partosApi.registrar);
export const useCadastrarRacao = () => useRegistrar("racoes", racoesApi.cadastrar);
