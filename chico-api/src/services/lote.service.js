import loteRepository from "../repositories/lote.repository.js";
import movimentacaoRepository from "../repositories/loteMovimentacao.repository.js";
import AppError from "../utils/appError.utils.js";
import {
  FASES_PRODUTIVAS,
  ORIGENS_ANIMAL,
  PREFIXO_FASE,
} from "../models/Lote.js";
import { TIPOS_MOVIMENTACAO } from "../models/LoteMovimentacao.js";

const MAX_PROFUNDIDADE_LINHAGEM = 20;

// Gera um código sequencial por fase dentro da granja (ex.: T-002).
// O índice único {farm, codigo} é o backstop final contra colisão por corrida.
async function gerarCodigo(farmId, fase) {
  const prefixo = PREFIXO_FASE[fase];
  const total = await loteRepository.countByFarmAndFase(farmId, fase);
  let seq = total + 1;

  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const codigo = `${prefixo}-${String(seq).padStart(3, "0")}`;
    const existe = await loteRepository.findByFarmAndCodigo(farmId, codigo);
    if (!existe) return codigo;
    seq++;
  }
  throw new AppError(
    "Não foi possível gerar um código único automaticamente. Informe um código manualmente.",
    409,
  );
}

class LoteService {
  async criar(farmId, userId, payload) {
    const {
      codigo,
      nome,
      descricao,
      fase,
      origem,
      quantidadeInicial,
      pesoMedioInicial,
      dataEntrada,
      observacoes,
      lotesOrigem,
    } = payload;

    if (!nome || !fase || !origem) {
      throw new AppError("Nome, fase e origem são obrigatórios", 400);
    }
    if (!FASES_PRODUTIVAS.includes(fase)) {
      throw new AppError("Fase produtiva inválida", 400);
    }
    if (!ORIGENS_ANIMAL.includes(origem)) {
      throw new AppError("Origem dos animais inválida", 400);
    }

    const qtd = Number(quantidadeInicial);
    if (!Number.isInteger(qtd) || qtd < 0) {
      throw new AppError(
        "A quantidade inicial deve ser um inteiro maior ou igual a zero",
        400,
      );
    }

    // Define o código (informado ou gerado)
    let codigoFinal = codigo?.trim()?.toUpperCase();
    if (codigoFinal) {
      const existe = await loteRepository.findByFarmAndCodigo(
        farmId,
        codigoFinal,
      );
      if (existe) {
        throw new AppError(
          "Já existe um lote com este código nesta granja",
          409,
        );
      }
    } else {
      codigoFinal = await gerarCodigo(farmId, fase);
    }

    // Valida que os lotes de origem pertencem à MESMA granja (rastreabilidade segura)
    const origens = Array.isArray(lotesOrigem) ? lotesOrigem : [];
    for (const origemId of origens) {
      const loteOrigem = await loteRepository.findByFarmAndId(farmId, origemId);
      if (!loteOrigem) {
        throw new AppError(
          "Um dos lotes de origem informados não existe nesta granja",
          400,
        );
      }
    }

    const peso = Number(pesoMedioInicial) || 0;

    const lote = await loteRepository.create({
      farm: farmId,
      codigo: codigoFinal,
      nome,
      descricao,
      fase,
      origem,
      quantidadeInicial: qtd,
      quantidadeAtual: qtd,
      pesoMedioInicial: peso,
      pesoMedioAtual: peso,
      dataEntrada: dataEntrada ? new Date(dataEntrada) : new Date(),
      observacoes,
      lotesOrigem: origens,
      criadoPor: userId,
    });

    // Registra a entrada inicial no livro-razão (genesis).
    // (Se seu Mongo for replica set, vale envolver criação + genesis numa transação.)
    await movimentacaoRepository.create({
      farm: farmId,
      lote: lote._id,
      tipo: "entrada_inicial",
      quantidade: qtd,
      quantidadeResultante: qtd,
      pesoMedioMomento: peso,
      motivo: "Criação do lote",
      data: lote.dataEntrada,
      registradoPor: userId,
    });

    return lote;
  }

  async listar(farmId, filtros) {
    return loteRepository.list(farmId, filtros);
  }

  async buscarPorId(farmId, loteId) {
    const lote = await loteRepository.findByFarmAndId(farmId, loteId, {
      populateOrigem: true,
    });
    if (!lote) throw new AppError("Lote não encontrado", 404);
    return lote;
  }

  // PATCH descritivo: só campos de metadado. Nunca código, quantidade, fase,
  // status ou datas — essas mudam por operações próprias, não por edição livre.
  async atualizarDados(farmId, loteId, payload) {
    const lote = await loteRepository.findByFarmAndId(farmId, loteId);
    if (!lote) throw new AppError("Lote não encontrado", 404);
    if (lote.status === "cancelado") {
      throw new AppError("Lote cancelado não aceita novos registros", 409);
    }

    const camposPermitidos = ["nome", "descricao", "observacoes"];
    for (const campo of camposPermitidos) {
      if (payload[campo] !== undefined) lote[campo] = payload[campo];
    }
    await loteRepository.save(lote);
    return lote;
  }

  async finalizar(farmId, userId, loteId, { dataSaida } = {}) {
    const lote = await loteRepository.findByFarmAndId(farmId, loteId);
    if (!lote) throw new AppError("Lote não encontrado", 404);
    if (lote.status === "finalizado") {
      throw new AppError("Lote já está finalizado", 409);
    }
    if (lote.status === "cancelado") {
      throw new AppError("Não é possível finalizar um lote cancelado", 409);
    }

    lote.status = "finalizado";
    lote.dataSaida = dataSaida ? new Date(dataSaida) : new Date();
    lote.finalizadoPor = userId;
    await loteRepository.save(lote);
    return lote;
  }

  async cancelar(farmId, userId, loteId, { motivo } = {}) {
    const lote = await loteRepository.findByFarmAndId(farmId, loteId);
    if (!lote) throw new AppError("Lote não encontrado", 404);
    if (lote.status === "cancelado") {
      throw new AppError("Lote já está cancelado", 409);
    }
    // Decisão: só lotes ativos podem ser cancelados (um lote finalizado já
    // encerrou seu ciclo). Ajuste aqui se a regra mudar.
    if (lote.status === "finalizado") {
      throw new AppError("Um lote finalizado não pode ser cancelado", 409);
    }

    lote.status = "cancelado";
    lote.motivoCancelamento = motivo || null;
    lote.canceladoPor = userId;
    lote.dataSaida = lote.dataSaida || new Date();
    await loteRepository.save(lote);
    return lote;
  }

  // -------------------------------------------------------------------------
  // SEAM para módulos futuros (Mortalidade, Vendas, Abates, Transferências...).
  // É o único caminho para alterar o efetivo: aplica o delta atomicamente e
  // registra no livro-razão. Não há rota pública para isto ainda — cada módulo
  // futuro exporá suas próprias operações chamando este método.
  // -------------------------------------------------------------------------
  async registrarMovimentacao(
    farmId,
    userId,
    loteId,
    { tipo, quantidade, motivo, pesoMedioMomento, referencia } = {},
  ) {
    if (!TIPOS_MOVIMENTACAO.includes(tipo)) {
      throw new AppError("Tipo de movimentação inválido", 400);
    }
    const delta = Number(quantidade);
    if (!Number.isInteger(delta) || delta === 0) {
      throw new AppError(
        "A quantidade da movimentação deve ser um inteiro diferente de zero",
        400,
      );
    }

    const atualizado = await loteRepository.aplicarDelta(farmId, loteId, delta);
    if (!atualizado) {
      // Descobre o motivo exato para uma resposta precisa
      const lote = await loteRepository.findByFarmAndId(farmId, loteId);
      if (!lote) throw new AppError("Lote não encontrado", 404);
      if (lote.status !== "ativo") {
        throw new AppError(
          "O lote não está ativo e não aceita movimentações",
          409,
        );
      }
      throw new AppError(
        "Quantidade insuficiente: a movimentação deixaria o efetivo negativo",
        400,
      );
    }

    await movimentacaoRepository.create({
      farm: farmId,
      lote: loteId,
      tipo,
      quantidade: delta,
      quantidadeResultante: atualizado.quantidadeAtual,
      pesoMedioMomento: pesoMedioMomento ?? atualizado.pesoMedioAtual,
      motivo: motivo || "",
      referencia: referencia || undefined,
      registradoPor: userId,
    });

    return atualizado;
  }

  // Seam para o módulo de Pesagens (atualizará o peso médio atual do lote).
  async atualizarPesoMedio(farmId, loteId, novoPeso) {
    const peso = Number(novoPeso);
    if (!(peso >= 0)) throw new AppError("Peso médio inválido", 400);

    const lote = await loteRepository.findByFarmAndId(farmId, loteId);
    if (!lote) throw new AppError("Lote não encontrado", 404);
    if (lote.status !== "ativo") {
      throw new AppError("O lote não está ativo", 409);
    }
    lote.pesoMedioAtual = peso;
    await loteRepository.save(lote);
    return lote;
  }

  async buscarMovimentacoes(farmId, loteId) {
    const lote = await loteRepository.findByFarmAndId(farmId, loteId);
    if (!lote) throw new AppError("Lote não encontrado", 404);
    return movimentacaoRepository.listByLote(farmId, loteId);
  }

  // Rastreabilidade: sobe pelos ancestrais (lotesOrigem) e desce pelos
  // descendentes (lotes que apontam para este como origem).
  async buscarLinhagem(farmId, loteId) {
    const lote = await loteRepository.findByFarmAndId(farmId, loteId);
    if (!lote) throw new AppError("Lote não encontrado", 404);

    const ancestrais = await this._coletarAncestrais(
      farmId,
      lote,
      new Set(),
      0,
    );
    const descendentes = await this._coletarDescendentes(
      farmId,
      lote._id,
      new Set(),
      0,
    );
    return { lote, ancestrais, descendentes };
  }

  async _coletarAncestrais(farmId, lote, visitados, profundidade) {
    if (profundidade >= MAX_PROFUNDIDADE_LINHAGEM) return [];
    const resultado = [];
    for (const origemId of lote.lotesOrigem || []) {
      const chave = String(origemId);
      if (visitados.has(chave)) continue;
      visitados.add(chave);
      const pai = await loteRepository.findByFarmAndId(farmId, origemId);
      if (!pai) continue;
      resultado.push(pai);
      const acima = await this._coletarAncestrais(
        farmId,
        pai,
        visitados,
        profundidade + 1,
      );
      resultado.push(...acima);
    }
    return resultado;
  }

  async _coletarDescendentes(farmId, loteId, visitados, profundidade) {
    if (profundidade >= MAX_PROFUNDIDADE_LINHAGEM) return [];
    const filhos = await loteRepository.findDescendentes(farmId, loteId);
    const resultado = [];
    for (const filho of filhos) {
      const chave = String(filho._id);
      if (visitados.has(chave)) continue;
      visitados.add(chave);
      resultado.push(filho);
      const abaixo = await this._coletarDescendentes(
        farmId,
        filho._id,
        visitados,
        profundidade + 1,
      );
      resultado.push(...abaixo);
    }
    return resultado;
  }
}

export default new LoteService();
