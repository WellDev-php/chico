import baiaRepository from "../repositories/baia.repository.js";
import ocupacaoRepository from "../repositories/baiaOcupacao.repository.js";
import loteRepository from "../repositories/lote.repository.js";
import AppError from "../utils/appError.utils.js";
import { FINALIDADES_BAIA } from "../models/Baia.js";

// Gera código sequencial por granja (ex.: B-001). Informe um manualmente para
// usar outra convenção. O índice único {farm, codigo} é o backstop final.
async function gerarCodigo(farmId) {
  const total = await baiaRepository.countByFarm(farmId);
  let seq = total + 1;
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const codigo = `B-${String(seq).padStart(3, "0")}`;
    const existe = await baiaRepository.findByFarmAndCodigo(farmId, codigo);
    if (!existe) return codigo;
    seq++;
  }
  throw new AppError(
    "Não foi possível gerar um código único automaticamente. Informe um código manualmente.",
    409,
  );
}

class BaiaService {
  async criar(farmId, userId, payload) {
    const {
      codigo,
      nome,
      descricao,
      setor,
      finalidade,
      capacidadeMaxima,
      areaM2,
      estrutura,
      observacoes,
    } = payload;

    if (!nome || !finalidade) {
      throw new AppError("Nome e finalidade são obrigatórios", 400);
    }
    if (!FINALIDADES_BAIA.includes(finalidade)) {
      throw new AppError("Finalidade da baia inválida", 400);
    }
    const capacidade = Number(capacidadeMaxima);
    if (!Number.isInteger(capacidade) || capacidade <= 0) {
      throw new AppError(
        "A capacidade máxima deve ser um inteiro maior que zero",
        400,
      );
    }

    let codigoFinal = codigo?.trim()?.toUpperCase();
    if (codigoFinal) {
      const existe = await baiaRepository.findByFarmAndCodigo(
        farmId,
        codigoFinal,
      );
      if (existe) {
        throw new AppError(
          "Já existe uma baia com este código nesta granja",
          409,
        );
      }
    } else {
      codigoFinal = await gerarCodigo(farmId);
    }

    const baia = await baiaRepository.create({
      farm: farmId,
      codigo: codigoFinal,
      nome,
      descricao,
      setor,
      finalidade,
      capacidadeMaxima: capacidade,
      quantidadeAtual: 0,
      areaM2: areaM2 ?? null,
      estrutura: estrutura || {},
      observacoes,
      status: "disponivel",
      criadoPor: userId,
    });

    return baia;
  }

  async listar(farmId, filtros) {
    return baiaRepository.list(farmId, filtros);
  }

  async buscarPorId(farmId, baiaId) {
    const baia = await baiaRepository.findByFarmAndId(farmId, baiaId);
    if (!baia) throw new AppError("Baia não encontrada", 404);
    return baia;
  }

  // PATCH de metadados. Capacidade e finalidade entram aqui com guardas;
  // código e quantidade nunca são editáveis por aqui; status tem rotas próprias.
  async atualizarDados(farmId, baiaId, payload) {
    const baia = await baiaRepository.findByFarmAndId(farmId, baiaId);
    if (!baia) throw new AppError("Baia não encontrada", 404);
    if (!baia.ativa) {
      throw new AppError("Baia desativada não pode ser editada", 409);
    }

    const simples = ["nome", "descricao", "setor", "observacoes", "areaM2"];
    for (const campo of simples) {
      if (payload[campo] !== undefined) baia[campo] = payload[campo];
    }

    if (payload.estrutura && typeof payload.estrutura === "object") {
      for (const [chave, valor] of Object.entries(payload.estrutura)) {
        baia.estrutura[chave] = valor;
      }
    }

    if (payload.capacidadeMaxima !== undefined) {
      const capacidade = Number(payload.capacidadeMaxima);
      if (!Number.isInteger(capacidade) || capacidade <= 0) {
        throw new AppError("Capacidade máxima inválida", 400);
      }
      if (capacidade < baia.quantidadeAtual) {
        throw new AppError(
          "A capacidade não pode ser menor que a ocupação atual da baia",
          409,
        );
      }
      baia.capacidadeMaxima = capacidade;
    }

    if (payload.finalidade !== undefined) {
      if (!FINALIDADES_BAIA.includes(payload.finalidade)) {
        throw new AppError("Finalidade da baia inválida", 400);
      }
      if (baia.quantidadeAtual > 0) {
        throw new AppError(
          "Só é possível alterar a finalidade de uma baia vazia",
          409,
        );
      }
      baia.finalidade = payload.finalidade;
    }

    await baiaRepository.save(baia);
    return baia;
  }

  // ---- Transições de status operacional ----

  async enviarParaLimpeza(farmId, userId, baiaId, { motivo } = {}) {
    return this._mudarStatusOperacional(farmId, baiaId, "em_limpeza", motivo, {
      exigeVazia: true,
    });
  }

  async enviarParaManutencao(farmId, userId, baiaId, { motivo } = {}) {
    return this._mudarStatusOperacional(
      farmId,
      baiaId,
      "em_manutencao",
      motivo,
      {
        exigeVazia: true,
      },
    );
  }

  // Interdição pode ocorrer mesmo com animais (emergência sanitária/biossegurança)
  async interditar(farmId, userId, baiaId, { motivo } = {}) {
    return this._mudarStatusOperacional(farmId, baiaId, "interditada", motivo, {
      exigeVazia: false,
    });
  }

  // Volta a baia à operação: ocupada se ainda tem animais, senão disponível.
  async liberar(farmId, userId, baiaId) {
    const baia = await baiaRepository.findByFarmAndId(farmId, baiaId);
    if (!baia) throw new AppError("Baia não encontrada", 404);
    if (!baia.ativa) throw new AppError("Baia desativada", 409);
    if (["disponivel", "ocupada"].includes(baia.status)) {
      throw new AppError("A baia já está operacional", 409);
    }
    baia.status = baia.quantidadeAtual > 0 ? "ocupada" : "disponivel";
    baia.motivoStatus = null;
    await baiaRepository.save(baia);
    return baia;
  }

  async _mudarStatusOperacional(
    farmId,
    baiaId,
    novoStatus,
    motivo,
    { exigeVazia },
  ) {
    const baia = await baiaRepository.findByFarmAndId(farmId, baiaId);
    if (!baia) throw new AppError("Baia não encontrada", 404);
    if (!baia.ativa) throw new AppError("Baia desativada", 409);
    if (baia.status === novoStatus) {
      throw new AppError(`A baia já está em "${novoStatus}"`, 409);
    }
    if (exigeVazia && baia.quantidadeAtual > 0) {
      throw new AppError(
        "Esvazie a baia antes de enviá-la para limpeza ou manutenção",
        409,
      );
    }
    baia.status = novoStatus;
    baia.motivoStatus = motivo || null;
    await baiaRepository.save(baia);
    return baia;
  }

  // Soft delete: desativa a baia (histórico preservado). Só se estiver vazia.
  async desativar(farmId, userId, baiaId, { motivo } = {}) {
    const baia = await baiaRepository.findByFarmAndId(farmId, baiaId);
    if (!baia) throw new AppError("Baia não encontrada", 404);
    if (!baia.ativa) throw new AppError("Baia já está desativada", 409);
    if (baia.quantidadeAtual > 0) {
      throw new AppError("Não é possível desativar uma baia ocupada", 409);
    }
    baia.ativa = false;
    baia.desativadaEm = new Date();
    baia.desativadaPor = userId;
    if (motivo) baia.motivoStatus = motivo;
    await baiaRepository.save(baia);
    return baia;
  }

  // ---- Ocupação (integração com Lotes) ----

  async alojarLote(
    farmId,
    userId,
    baiaId,
    { loteId, quantidade, dataEntrada },
  ) {
    const qtd = Number(quantidade);
    if (!Number.isInteger(qtd) || qtd <= 0) {
      throw new AppError(
        "A quantidade a alojar deve ser um inteiro maior que zero",
        400,
      );
    }

    const lote = await loteRepository.findByFarmAndId(farmId, loteId);
    if (!lote) throw new AppError("Lote não encontrado nesta granja", 404);
    if (lote.status !== "ativo") {
      throw new AppError("Apenas lotes ativos podem ser alojados", 409);
    }

    // Ocupa vagas atomicamente (capacidade + status + ativa numa só query)
    const baia = await baiaRepository.ocuparVagas(farmId, baiaId, qtd);
    if (!baia) {
      const atual = await baiaRepository.findByFarmAndId(farmId, baiaId);
      if (!atual) throw new AppError("Baia não encontrada", 404);
      if (!atual.ativa) throw new AppError("Baia desativada", 409);
      if (!["disponivel", "ocupada"].includes(atual.status)) {
        throw new AppError(
          `Baia em "${atual.status}" não pode receber animais`,
          409,
        );
      }
      throw new AppError(
        `Capacidade excedida: a baia comporta mais ${atual.vagasDisponiveis()} animal(is)`,
        409,
      );
    }

    const ocupacao = await ocupacaoRepository.create({
      farm: farmId,
      baia: baiaId,
      lote: loteId,
      quantidadeInicial: qtd,
      status: "ativa",
      dataEntrada: dataEntrada ? new Date(dataEntrada) : new Date(),
      registradoPor: userId,
    });

    return { baia, ocupacao };
  }

  async encerrarOcupacao(
    farmId,
    userId,
    baiaId,
    ocupacaoId,
    { dataSaida, motivoSaida, politicaPosSaida } = {},
  ) {
    const ocupacao = await ocupacaoRepository.findByFarmAndId(
      farmId,
      ocupacaoId,
    );
    if (!ocupacao || String(ocupacao.baia) !== String(baiaId)) {
      throw new AppError("Ocupação não encontrada nesta baia", 404);
    }
    if (ocupacao.status !== "ativa") {
      throw new AppError("Esta ocupação já foi encerrada", 409);
    }

    // Libera exatamente o que esta ocupação havia somado ao efetivo da baia.
    const qtd = ocupacao.quantidadeInicial;
    const baia = await baiaRepository.liberarVagas(farmId, baiaId, qtd);
    if (!baia) {
      throw new AppError("Falha ao liberar as vagas da baia", 409);
    }

    ocupacao.status = "encerrada";
    ocupacao.dataSaida = dataSaida ? new Date(dataSaida) : new Date();
    ocupacao.quantidadeFinal = qtd;
    ocupacao.motivoSaida = motivoSaida || "";
    ocupacao.encerradoPor = userId;
    await ocupacaoRepository.save(ocupacao);

    // Política pós-saída quando a baia fica vazia: disponível (padrão) ou limpeza.
    if (baia.quantidadeAtual === 0) {
      baia.status =
        politicaPosSaida === "em_limpeza" ? "em_limpeza" : "disponivel";
      await baiaRepository.save(baia);
    }

    return { baia, ocupacao };
  }

  async listarOcupacoes(farmId, baiaId) {
    const baia = await baiaRepository.findByFarmAndId(farmId, baiaId);
    if (!baia) throw new AppError("Baia não encontrada", 404);
    return ocupacaoRepository.listByBaia(farmId, baiaId);
  }
}

export default new BaiaService();
