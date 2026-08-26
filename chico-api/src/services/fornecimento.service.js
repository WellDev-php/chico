import fornecimentoRepository from "../repositories/fornecimento.repository.js";
import racaoRepository from "../repositories/racao.repository.js";
import loteRepository from "../repositories/lote.repository.js";
import baiaRepository from "../repositories/baia.repository.js";
import AppError from "../utils/appError.utils.js";
import { DESTINOS_FORNECIMENTO } from "../models/Fornecimento.js";

const arredondar = (n) => Number(Number(n).toFixed(3));

class FornecimentoService {
  async _construir(
    farmId,
    userId,
    payload,
    { corrigeFornecimento = null } = {},
  ) {
    const {
      data,
      horario,
      tipoFornecimento,
      racaoId,
      quantidadeFornecida,
      unidadeMedida,
      destino,
      loteId,
      baiaId,
      animalId,
      animalIdentificacao,
      consumo = {},
      observacoes,
    } = payload;

    if (!DESTINOS_FORNECIMENTO.includes(destino)) {
      throw new AppError("Destino inválido (lote, baia ou animal)", 400);
    }
    const quantidade = Number(quantidadeFornecida);
    if (!(quantidade > 0)) {
      throw new AppError(
        "Informe uma quantidade fornecida maior que zero",
        400,
      );
    }

    // Ração: deve existir, pertencer à granja e estar ativa
    const racao = await racaoRepository.findByFarmAndId(farmId, racaoId);
    if (!racao) throw new AppError("Ração não encontrada nesta granja", 404);
    if (!racao.ativa) {
      throw new AppError("Ração desativada não pode ser fornecida", 409);
    }

    // Coerência do destino com o vínculo informado
    if (destino === "lote") {
      if (!loteId) throw new AppError("Destino lote exige um lote", 400);
      const lote = await loteRepository.findByFarmAndId(farmId, loteId);
      if (!lote) throw new AppError("Lote não encontrado nesta granja", 404);
    } else if (destino === "baia") {
      if (!baiaId) throw new AppError("Destino baia exige uma baia", 400);
      const baia = await baiaRepository.findByFarmAndId(farmId, baiaId);
      if (!baia) throw new AppError("Baia não encontrada nesta granja", 404);
    } else if (destino === "animal") {
      if (!animalId && !animalIdentificacao) {
        throw new AppError(
          "Destino animal exige o animal (id ou identificação)",
          400,
        );
      }
    }

    // Consumo efetivo: derivado, se sobra/desperdício forem informados
    let consumoEfetivo = consumo.consumoEfetivo ?? null;
    if (
      consumoEfetivo == null &&
      (consumo.sobra != null || consumo.desperdicio != null)
    ) {
      const sobra = Number(consumo.sobra || 0);
      const desperdicio = Number(consumo.desperdicio || 0);
      consumoEfetivo = Math.max(0, quantidade - sobra - desperdicio);
    }

    // Custo: snapshot do preço de referência da ração no momento
    const precoUnitario = racao.precoReferencia ?? null;
    const custoEstimado =
      precoUnitario != null ? arredondar(quantidade * precoUnitario) : null;

    return fornecimentoRepository.create({
      farm: farmId,
      data: data ? new Date(data) : new Date(),
      horario: horario || null,
      tipoFornecimento: tipoFornecimento || null,
      racao: racao._id,
      quantidadeFornecida: quantidade,
      unidadeMedida: unidadeMedida || racao.unidadeMedida,
      destino,
      lote: loteId || null,
      baia: baiaId || null,
      animal: animalId || null,
      animalIdentificacao: animalIdentificacao || null,
      consumo: {
        sobra: consumo.sobra != null ? Number(consumo.sobra) : null,
        desperdicio:
          consumo.desperdicio != null ? Number(consumo.desperdicio) : null,
        consumoEfetivo,
      },
      precoUnitarioMomento: precoUnitario,
      custoEstimado,
      observacoes: observacoes || "",
      responsavel: userId,
      status: "ativa",
      corrigeFornecimento,
    });
  }

  async registrar(farmId, userId, payload) {
    return this._construir(farmId, userId, payload);
  }

  async cancelar(farmId, userId, id, { motivo } = {}) {
    const forn = await fornecimentoRepository.findByFarmAndId(farmId, id);
    if (!forn) throw new AppError("Fornecimento não encontrado", 404);
    if (forn.status !== "ativa") {
      throw new AppError(
        "Apenas fornecimentos ativos podem ser cancelados",
        409,
      );
    }
    forn.status = "cancelada";
    forn.motivoCancelamento = motivo || null;
    forn.canceladaPor = userId;
    await fornecimentoRepository.save(forn);
    return forn;
  }

  async corrigir(farmId, userId, id, payload) {
    const original = await fornecimentoRepository.findByFarmAndId(farmId, id);
    if (!original) throw new AppError("Fornecimento não encontrado", 404);
    if (original.status !== "ativa") {
      throw new AppError(
        "Apenas fornecimentos ativos podem ser corrigidos",
        409,
      );
    }

    const dados = {
      data: payload.data ?? original.data,
      horario: payload.horario ?? original.horario,
      tipoFornecimento: payload.tipoFornecimento ?? original.tipoFornecimento,
      racaoId: payload.racaoId ?? original.racao.toString(),
      quantidadeFornecida:
        payload.quantidadeFornecida ?? original.quantidadeFornecida,
      unidadeMedida: payload.unidadeMedida ?? original.unidadeMedida,
      destino: payload.destino ?? original.destino,
      loteId: payload.loteId ?? original.lote?.toString() ?? null,
      baiaId: payload.baiaId ?? original.baia?.toString() ?? null,
      animalId: payload.animalId ?? original.animal?.toString() ?? null,
      animalIdentificacao:
        payload.animalIdentificacao ?? original.animalIdentificacao,
      consumo: payload.consumo ?? original.consumo,
      observacoes: payload.observacoes ?? original.observacoes,
    };

    const correcao = await this._construir(farmId, userId, dados, {
      corrigeFornecimento: original._id,
    });

    original.status = "corrigida";
    original.corrigidaPor = userId;
    await fornecimentoRepository.save(original);

    return { original, correcao };
  }

  async listar(farmId, filtros) {
    return fornecimentoRepository.list(farmId, filtros);
  }

  async buscarPorId(farmId, id) {
    const forn = await fornecimentoRepository.findByFarmAndId(farmId, id);
    if (!forn) throw new AppError("Fornecimento não encontrado", 404);
    return forn;
  }

  // Resumo de consumo por destino (lote/baia/animal): por ração + totais
  async _resumoConsumo(farmId, campo, id, filtros) {
    const linhas = await fornecimentoRepository.consumoPorDestino(
      farmId,
      campo,
      id,
      filtros,
    );
    const racaoIds = linhas.map((l) => l._id);
    const racoes = await racaoRepository.findManyByIds(farmId, racaoIds);
    const mapa = new Map(racoes.map((r) => [String(r._id), r]));

    const porRacao = linhas.map((l) => {
      const r = mapa.get(String(l._id));
      return {
        racao: r
          ? { id: r._id, nome: r.nome, codigo: r.codigo }
          : { id: l._id },
        totalFornecido: arredondar(l.totalFornecido),
        totalConsumoEfetivo: arredondar(l.totalConsumoEfetivo),
        totalCusto: arredondar(l.totalCusto),
        registros: l.registros,
      };
    });

    const totais = porRacao.reduce(
      (acc, r) => ({
        totalFornecido: acc.totalFornecido + r.totalFornecido,
        totalCusto: acc.totalCusto + r.totalCusto,
      }),
      { totalFornecido: 0, totalCusto: 0 },
    );

    return {
      porRacao,
      totais: {
        totalFornecido: arredondar(totais.totalFornecido),
        totalCusto: arredondar(totais.totalCusto),
      },
    };
  }

  async consumoLote(farmId, loteId, filtros) {
    const lote = await loteRepository.findByFarmAndId(farmId, loteId);
    if (!lote) throw new AppError("Lote não encontrado", 404);
    return this._resumoConsumo(farmId, "lote", loteId, filtros);
  }

  async consumoBaia(farmId, baiaId, filtros) {
    const baia = await baiaRepository.findByFarmAndId(farmId, baiaId);
    if (!baia) throw new AppError("Baia não encontrada", 404);
    return this._resumoConsumo(farmId, "baia", baiaId, filtros);
  }

  async consumoAnimal(farmId, animalId, filtros) {
    return this._resumoConsumo(farmId, "animal", animalId, filtros);
  }
}

export default new FornecimentoService();
