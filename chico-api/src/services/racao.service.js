import racaoRepository from "../repositories/racao.repository.js";
import AppError from "../utils/appError.utils.js";
import { FASES_RACAO, UNIDADES_RACAO } from "../models/Racao.js";

async function gerarCodigo(farmId) {
  const total = await racaoRepository.countByFarm(farmId);
  let seq = total + 1;
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const codigo = `RAC-${String(seq).padStart(3, "0")}`;
    const existe = await racaoRepository.findByFarmAndCodigo(farmId, codigo);
    if (!existe) return codigo;
    seq++;
  }
  throw new AppError(
    "Não foi possível gerar um código único. Informe um manualmente.",
    409,
  );
}

class RacaoService {
  async cadastrar(farmId, userId, payload) {
    const {
      codigo,
      nome,
      faseIndicada,
      descricao,
      fabricante,
      formulacao,
      unidadeMedida,
      precoReferencia,
      observacoes,
    } = payload;

    if (!nome) throw new AppError("O nome da ração é obrigatório", 400);
    if (faseIndicada && !FASES_RACAO.includes(faseIndicada)) {
      throw new AppError("Fase indicada inválida", 400);
    }
    if (unidadeMedida && !UNIDADES_RACAO.includes(unidadeMedida)) {
      throw new AppError("Unidade de medida inválida", 400);
    }

    let codigoFinal = codigo?.trim()?.toUpperCase();
    if (codigoFinal) {
      const existe = await racaoRepository.findByFarmAndCodigo(
        farmId,
        codigoFinal,
      );
      if (existe) {
        throw new AppError(
          "Já existe uma ração com este código nesta granja",
          409,
        );
      }
    } else {
      codigoFinal = await gerarCodigo(farmId);
    }

    return racaoRepository.create({
      farm: farmId,
      codigo: codigoFinal,
      nome,
      faseIndicada: faseIndicada || null,
      descricao,
      fabricante: fabricante || null,
      formulacao: formulacao || null,
      unidadeMedida: unidadeMedida || "kg",
      precoReferencia: precoReferencia != null ? Number(precoReferencia) : null,
      observacoes,
      criadoPor: userId,
    });
  }

  async listar(farmId, filtros) {
    return racaoRepository.list(farmId, filtros);
  }

  async buscarPorId(farmId, racaoId) {
    const racao = await racaoRepository.findByFarmAndId(farmId, racaoId);
    if (!racao) throw new AppError("Ração não encontrada", 404);
    return racao;
  }

  async atualizarDados(farmId, racaoId, payload) {
    const racao = await racaoRepository.findByFarmAndId(farmId, racaoId);
    if (!racao) throw new AppError("Ração não encontrada", 404);
    if (!racao.ativa) {
      throw new AppError("Ração desativada não pode ser editada", 409);
    }

    const simples = [
      "nome",
      "descricao",
      "fabricante",
      "observacoes",
      "formulacao",
    ];
    for (const campo of simples) {
      if (payload[campo] !== undefined) racao[campo] = payload[campo];
    }
    if (payload.faseIndicada !== undefined) {
      if (payload.faseIndicada && !FASES_RACAO.includes(payload.faseIndicada)) {
        throw new AppError("Fase indicada inválida", 400);
      }
      racao.faseIndicada = payload.faseIndicada || null;
    }
    if (payload.unidadeMedida !== undefined) {
      if (!UNIDADES_RACAO.includes(payload.unidadeMedida)) {
        throw new AppError("Unidade de medida inválida", 400);
      }
      racao.unidadeMedida = payload.unidadeMedida;
    }
    if (payload.precoReferencia !== undefined) {
      racao.precoReferencia =
        payload.precoReferencia != null
          ? Number(payload.precoReferencia)
          : null;
    }

    await racaoRepository.save(racao);
    return racao;
  }

  async desativar(farmId, userId, racaoId) {
    const racao = await racaoRepository.findByFarmAndId(farmId, racaoId);
    if (!racao) throw new AppError("Ração não encontrada", 404);
    if (!racao.ativa) throw new AppError("Ração já está desativada", 409);
    racao.ativa = false;
    racao.desativadaEm = new Date();
    racao.desativadaPor = userId;
    await racaoRepository.save(racao);
    return racao;
  }
}

export default new RacaoService();
