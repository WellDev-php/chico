import vacinacaoRepository from "../repositories/vacinacao.repository.js";
import loteRepository from "../repositories/lote.repository.js";
import baiaRepository from "../repositories/baia.repository.js";
import AppError from "../utils/appError.utils.js";
import {
  ALVOS_VACINACAO,
  TIPOS_VACINACAO,
  VIAS_APLICACAO,
  UNIDADES_DOSE,
} from "../models/Vacinacao.js";

const arredondar = (n) => Number(Number(n).toFixed(3));
const DIA_MS = 86_400_000;

class VacinacaoService {
  // Monta e valida uma vacinação (reutilizado por registrar, corrigir e reforço).
  async _construir(farmId, userId, payload, { corrigeVacinacao = null } = {}) {
    const {
      alvo,
      tipo,
      loteId,
      animalId,
      animalIdentificacao,
      baiaId,
      data,
      vacina,
      viaAplicacao,
      localAplicacao,
      dose,
      unidadeDose,
      motivo,
      observacoes,
      reforco,
      protocoloId,
      protocoloEtapa,
      estoqueLoteId,
    } = payload;

    if (!ALVOS_VACINACAO.includes(alvo)) {
      throw new AppError("Alvo inválido (lote ou individual)", 400);
    }
    if (!TIPOS_VACINACAO.includes(tipo)) {
      throw new AppError("Tipo de vacinação inválido", 400);
    }
    if (!VIAS_APLICACAO.includes(viaAplicacao)) {
      throw new AppError("Via de aplicação inválida", 400);
    }
    if (!vacina || !vacina.nome) {
      throw new AppError("Informe ao menos o nome da vacina", 400);
    }
    if (dose != null && !UNIDADES_DOSE.includes(unidadeDose)) {
      throw new AppError(
        "Ao informar a dose, informe também a unidade (ml, dose, mg, ui)",
        400,
      );
    }

    // Vínculo obrigatório: lote OU animal
    let lote = null;
    if (loteId) {
      lote = await loteRepository.findByFarmAndId(farmId, loteId);
      if (!lote) throw new AppError("Lote não encontrado nesta granja", 404);
    }
    if (alvo === "individual" && !animalId && !animalIdentificacao) {
      throw new AppError(
        "Vacinação individual exige o animal (id ou identificação)",
        400,
      );
    }
    if (alvo === "lote" && !lote) {
      throw new AppError("Vacinação por lote exige um lote válido", 400);
    }
    if (!lote && !animalId && !animalIdentificacao) {
      throw new AppError(
        "A vacinação deve estar vinculada a um lote ou a um animal",
        400,
      );
    }
    if (baiaId) {
      const baia = await baiaRepository.findByFarmAndId(farmId, baiaId);
      if (!baia) throw new AppError("Baia não encontrada nesta granja", 404);
    }

    const dataAplicacao = data ? new Date(data) : new Date();

    // Quantidade e fase: snapshot do lote quando aplicável (cobertura futura)
    let quantidade;
    if (alvo === "individual") {
      quantidade = 1;
    } else {
      quantidade = payload.quantidadeAnimais
        ? Number(payload.quantidadeAnimais)
        : lote.quantidadeAtual;
    }
    if (!Number.isInteger(quantidade) || quantidade < 1) {
      throw new AppError("Quantidade de animais inválida", 400);
    }
    const faseProdutiva = payload.faseProdutiva || lote?.fase || null;

    // Reforço: calcula a data prevista a partir do intervalo, se não informada
    const reforcoFinal = { situacao: "nao_aplicavel", necessario: false };
    if (reforco?.necessario) {
      const intervalo = reforco.intervaloDias
        ? Number(reforco.intervaloDias)
        : null;
      let dataPrevista = reforco.dataPrevista
        ? new Date(reforco.dataPrevista)
        : null;
      if (!dataPrevista && intervalo) {
        dataPrevista = new Date(dataAplicacao.getTime() + intervalo * DIA_MS);
      }
      reforcoFinal.necessario = true;
      reforcoFinal.intervaloDias = intervalo;
      reforcoFinal.dataPrevista = dataPrevista;
      reforcoFinal.situacao = "pendente";
    }

    let carenciaDias = null;
    let liberadoParaAbateEm = null;
    if (payload.carenciaDias != null && payload.carenciaDias !== "") {
      carenciaDias = Number(payload.carenciaDias);
      if (!Number.isInteger(carenciaDias) || carenciaDias < 0) {
        throw new AppError("A carência deve ser um número inteiro de dias", 400);
      }
      liberadoParaAbateEm = new Date(dataAplicacao.getTime() + carenciaDias * DIA_MS);
    }

    const doseTotal = dose != null ? arredondar(Number(dose) * quantidade) : null;

    return vacinacaoRepository.create({
      farm: farmId,
      data: dataAplicacao,
      alvo,
      tipo,
      lote: lote?._id || null,
      animal: animalId || null,
      animalIdentificacao: animalIdentificacao || null,
      baia: baiaId || null,
      faseProdutiva,
      quantidadeAnimais: quantidade,
      vacina: {
        nome: vacina.nome,
        fabricante: vacina.fabricante || null,
        loteVacina: vacina.loteVacina || null,
        partida: vacina.partida || null,
        validade: vacina.validade ? new Date(vacina.validade) : null,
      },
      estoqueLoteId: estoqueLoteId || null,
      viaAplicacao,
      localAplicacao: localAplicacao || null,
      dose: dose != null ? Number(dose) : null,
      unidadeDose: dose != null ? unidadeDose : null,
      doseTotal,
      motivo: motivo || "",
      observacoes: observacoes || "",
      responsavel: userId,
      reforco: reforcoFinal,
      carenciaDias,
      liberadoParaAbateEm,
      protocoloId: protocoloId || null,
      protocoloEtapa: protocoloEtapa || null,
      status: "ativa",
      corrigeVacinacao,
    });
  }

  async registrar(farmId, userId, payload) {
    return this._construir(farmId, userId, payload);
  }

  async cancelar(farmId, userId, vacinacaoId, { motivo } = {}) {
    const vac = await vacinacaoRepository.findByFarmAndId(farmId, vacinacaoId);
    if (!vac) throw new AppError("Vacinação não encontrada", 404);
    if (vac.status !== "ativa") {
      throw new AppError("Apenas vacinações ativas podem ser canceladas", 409);
    }
    vac.status = "cancelada";
    vac.motivoCancelamento = motivo || null;
    vac.canceladaPor = userId;
    await vacinacaoRepository.save(vac);
    return vac;
  }

  // Correção = nova vacinação; a original vira "corrigida" (preserva histórico).
  async corrigir(farmId, userId, vacinacaoId, payload) {
    const original = await vacinacaoRepository.findByFarmAndId(
      farmId,
      vacinacaoId,
    );
    if (!original) throw new AppError("Vacinação não encontrada", 404);
    if (original.status !== "ativa") {
      throw new AppError("Apenas vacinações ativas podem ser corrigidas", 409);
    }

    const dados = this._mesclarComOriginal(original, payload);
    const correcao = await this._construir(farmId, userId, dados, {
      corrigeVacinacao: original._id,
    });

    original.status = "corrigida";
    original.corrigidaPor = userId;
    await vacinacaoRepository.save(original);

    return { original, correcao };
  }

  // Aplica o reforço de uma vacinação: cria um NOVO evento (tipo reforço) e
  // marca o reforço da original como realizado.
  async aplicarReforco(farmId, userId, vacinacaoId, payload) {
    const original = await vacinacaoRepository.findByFarmAndId(
      farmId,
      vacinacaoId,
    );
    if (!original) throw new AppError("Vacinação não encontrada", 404);
    if (original.status !== "ativa") {
      throw new AppError(
        "Só é possível reforçar uma vacinação ativa",
        409,
      );
    }
    if (!original.reforco?.necessario) {
      throw new AppError("Esta vacinação não previa reforço", 409);
    }
    if (original.reforco.situacao === "realizado") {
      throw new AppError("O reforço desta vacinação já foi aplicado", 409);
    }

    // O contexto vem da original; o payload pode ajustar data, vacina, dose etc.
    const dados = this._mesclarComOriginal(original, {
      ...payload,
      tipo: "reforco",
    });
    // O reforço aplicado, por padrão, não exige novo reforço (ajustável no payload)
    if (!payload.reforco) dados.reforco = { necessario: false };

    const reforco = await this._construir(farmId, userId, dados);

    original.reforco.situacao = "realizado";
    original.reforco.aplicacaoReforco = reforco._id;
    await vacinacaoRepository.save(original);

    return { original, reforco };
  }

  _mesclarComOriginal(original, payload) {
    return {
      alvo: payload.alvo ?? original.alvo,
      tipo: payload.tipo ?? original.tipo,
      loteId: payload.loteId ?? original.lote?.toString() ?? null,
      animalId: payload.animalId ?? original.animal?.toString() ?? null,
      animalIdentificacao:
        payload.animalIdentificacao ?? original.animalIdentificacao,
      baiaId: payload.baiaId ?? original.baia?.toString() ?? null,
      data: payload.data ?? undefined,
      faseProdutiva: payload.faseProdutiva ?? original.faseProdutiva,
      quantidadeAnimais:
        payload.quantidadeAnimais ?? original.quantidadeAnimais,
      vacina: payload.vacina ?? original.vacina.toObject(),
      estoqueLoteId: payload.estoqueLoteId ?? null,
      viaAplicacao: payload.viaAplicacao ?? original.viaAplicacao,
      localAplicacao: payload.localAplicacao ?? original.localAplicacao,
      dose: payload.dose ?? original.dose,
      unidadeDose: payload.unidadeDose ?? original.unidadeDose,
      motivo: payload.motivo ?? original.motivo,
      observacoes: payload.observacoes ?? original.observacoes,
      reforco: payload.reforco,
      carenciaDias: payload.carenciaDias ?? original.carenciaDias,
      protocoloId: payload.protocoloId ?? original.protocoloId,
      protocoloEtapa: payload.protocoloEtapa ?? original.protocoloEtapa,
    };
  }

  async listar(farmId, filtros) {
    return vacinacaoRepository.list(farmId, filtros);
  }

  async buscarPorId(farmId, vacinacaoId) {
    const vac = await vacinacaoRepository.findByFarmAndId(farmId, vacinacaoId);
    if (!vac) throw new AppError("Vacinação não encontrada", 404);
    return vac;
  }

  async historicoLote(farmId, loteId) {
    const lote = await loteRepository.findByFarmAndId(farmId, loteId);
    if (!lote) throw new AppError("Lote não encontrado", 404);
    return vacinacaoRepository.historicoLote(farmId, loteId);
  }

  async historicoAnimal(farmId, animalId) {
    return vacinacaoRepository.historicoAnimal(farmId, animalId);
  }

  async reforcosPendentes(farmId, { ate } = {}) {
    return vacinacaoRepository.reforcosPendentes(farmId, ate);
  }
}

export default new VacinacaoService();