import partoRepository from "../repositories/parto.repository.js";
import baiaRepository from "../repositories/baia.repository.js";
import loteRepository from "../repositories/lote.repository.js";
import AppError from "../utils/appError.utils.js";
import { TIPOS_PARTO } from "../models/Parto.js";
import matrizRepository from "../repositories/matriz.repository.js";
import reproducaoService from "./reproducao.service.js";

const arredondar = (n) => Number(Number(n).toFixed(3));
const DIA_MS = 86_400_000;

const inteiro = (valor, nome) => {
  const n = Number(valor ?? 0);
  if (!Number.isInteger(n) || n < 0) {
    throw new AppError(
      `${nome} deve ser um inteiro maior ou igual a zero`,
      400,
    );
  }
  return n;
};

class PartoService {
  async _construir(farmId, userId, payload, { corrigeParto = null } = {}) {
    const {
      matrizId,
      matrizIdentificacao,
      reprodutorId,
      reprodutorIdentificacao,
      gestacaoId,
      baiaId,
      loteId,
      inicio,
      termino,
      tipoParto,
      leitegada = {},
      observacoes,
    } = payload;

    // Matriz é obrigatória (ref ou identificação)
    if (!matrizId && !matrizIdentificacao) {
      throw new AppError("Informe a matriz responsável pelo parto", 400);
    }
    if (tipoParto && !TIPOS_PARTO.includes(tipoParto)) {
      throw new AppError("Tipo de parto inválido", 400);
    }
    if (!inicio) {
      throw new AppError("Informe a data/hora de início do parto", 400);
    }
    const dataInicio = new Date(inicio);
    let dataTermino = termino ? new Date(termino) : null;
    if (dataTermino && dataTermino < dataInicio) {
      throw new AppError(
        "O término do parto não pode ser anterior ao início",
        400,
      );
    }

    // Validação de contexto na mesma granja (quando informado)
    if (baiaId) {
      const baia = await baiaRepository.findByFarmAndId(farmId, baiaId);
      if (!baia) throw new AppError("Baia não encontrada nesta granja", 404);
    }
    if (loteId) {
      const lote = await loteRepository.findByFarmAndId(farmId, loteId);
      if (!lote) throw new AppError("Lote não encontrado nesta granja", 404);
    }

    // Categorias da leitegada
    const nascidosVivos = inteiro(leitegada.nascidosVivos, "Nascidos vivos");
    const natimortos = inteiro(leitegada.natimortos, "Natimortos");
    const mumificados = inteiro(leitegada.mumificados, "Mumificados");
    const inviaveis = inteiro(leitegada.inviaveis, "Inviáveis");
    const mortosDuranteParto = inteiro(
      leitegada.mortosDuranteParto,
      "Mortos durante o parto",
    );

    // CONVENÇÃO (ajustável): total = soma das quatro categorias primárias.
    // 'mortosDuranteParto' é informativo e não entra na soma por padrão.
    const totalCalculado = nascidosVivos + natimortos + mumificados + inviaveis;
    if (
      leitegada.totalNascidos != null &&
      Number(leitegada.totalNascidos) !== totalCalculado
    ) {
      throw new AppError(
        `O total de leitões (${leitegada.totalNascidos}) não confere com a soma das categorias (${totalCalculado})`,
        400,
      );
    }

    // Pesos
    const pesoTotal =
      leitegada.pesoTotal != null ? Number(leitegada.pesoTotal) : null;
    let pesoMedio =
      leitegada.pesoMedioNascimento != null
        ? Number(leitegada.pesoMedioNascimento)
        : null;
    if (pesoMedio == null && pesoTotal != null) {
      // Peso médio ao nascimento sobre nascidos vivos (ou total, se não houver vivos)
      const base = nascidosVivos > 0 ? nascidosVivos : totalCalculado;
      pesoMedio = base > 0 ? pesoTotal / base : null;
    }

    // Duração
    let duracaoMinutos =
      payload.duracaoMinutos != null ? Number(payload.duracaoMinutos) : null;
    if (duracaoMinutos == null && dataTermino) {
      duracaoMinutos = Math.round((dataTermino - dataInicio) / 60_000);
    }

    return partoRepository.create({
      farm: farmId,
      matriz: matrizId || null,
      matrizIdentificacao: matrizIdentificacao || null,
      reprodutor: reprodutorId || null,
      reprodutorIdentificacao: reprodutorIdentificacao || null,
      gestacao: gestacaoId || null,
      baia: baiaId || null,
      lote: loteId || null,
      inicio: dataInicio,
      termino: dataTermino,
      duracaoMinutos,
      tipoParto: tipoParto || "normal",
      leitegada: {
        nascidosVivos,
        natimortos,
        mumificados,
        inviaveis,
        mortosDuranteParto,
        totalNascidos: totalCalculado,
        pesoTotal: pesoTotal != null ? arredondar(pesoTotal) : null,
        pesoMedioNascimento: pesoMedio != null ? arredondar(pesoMedio) : null,
      },
      observacoes: observacoes || "",
      responsavel: userId,
      status: "ativa",
      corrigeParto,
    });

    // SEAM: quando o módulo de Gestação existir, é aqui que a gestação
    // correspondente (gestacaoId) deverá ser marcada como concluída e a matriz
    // liberada para novo ciclo. Hoje apenas preservamos o vínculo acima.
  }

  // Se a matriz estiver cadastrada (por id ou pelo brinco), o parto fica
  // vinculado a ela e encerra a gestação aberta. Sem cadastro, segue só com
  // a identificação textual, como antes.
  async registrar(farmId, userId, payload) {
    let matriz = null;
    if (payload.matrizId) {
      matriz = await matrizRepository.findByFarmAndId(farmId, payload.matrizId);
      if (!matriz) throw new AppError("Matriz não encontrada nesta granja", 404);
    } else if (payload.matrizIdentificacao) {
      matriz = await matrizRepository.findByFarmAndIdentificacao(farmId, payload.matrizIdentificacao);
    }
    if (matriz && matriz.status !== "ativa") {
      throw new AppError("A matriz informada não está mais no plantel", 409);
    }

    const parto = await this._construir(farmId, userId, {
      ...payload,
      matrizId: matriz?._id ?? null,
      matrizIdentificacao: matriz?.identificacao ?? payload.matrizIdentificacao,
    });

    if (matriz) {
      const gestacao = await reproducaoService.encerrarGestacaoPorParto(farmId, matriz, parto);
      if (gestacao) {
        parto.gestacao = gestacao._id;
        await partoRepository.save(parto);
      }
    }
    return parto;
  }

  async cancelar(farmId, userId, partoId, { motivo } = {}) {
    const parto = await partoRepository.findByFarmAndId(farmId, partoId);
    if (!parto) throw new AppError("Parto não encontrado", 404);
    if (parto.status !== "ativa") {
      throw new AppError("Apenas partos ativos podem ser cancelados", 409);
    }
    parto.status = "cancelada";
    parto.motivoCancelamento = motivo || null;
    parto.canceladaPor = userId;
    await partoRepository.save(parto);
    return parto;
  }

  // Correção = novo parto; o original vira "corrigida" (preserva histórico).
  async corrigir(farmId, userId, partoId, payload) {
    const original = await partoRepository.findByFarmAndId(farmId, partoId);
    if (!original) throw new AppError("Parto não encontrado", 404);
    if (original.status !== "ativa") {
      throw new AppError("Apenas partos ativos podem ser corrigidos", 409);
    }

    const dados = this._mesclarComOriginal(original, payload);
    const correcao = await this._construir(farmId, userId, dados, {
      corrigeParto: original._id,
    });

    original.status = "corrigida";
    original.corrigidaPor = userId;
    await partoRepository.save(original);

    return { original, correcao };
  }

  _mesclarComOriginal(original, payload) {
    const l = original.leitegada;
    return {
      matrizId: payload.matrizId ?? original.matriz?.toString() ?? null,
      matrizIdentificacao:
        payload.matrizIdentificacao ?? original.matrizIdentificacao,
      reprodutorId:
        payload.reprodutorId ?? original.reprodutor?.toString() ?? null,
      reprodutorIdentificacao:
        payload.reprodutorIdentificacao ?? original.reprodutorIdentificacao,
      gestacaoId: payload.gestacaoId ?? original.gestacao?.toString() ?? null,
      baiaId: payload.baiaId ?? original.baia?.toString() ?? null,
      loteId: payload.loteId ?? original.lote?.toString() ?? null,
      inicio: payload.inicio ?? original.inicio,
      termino: payload.termino ?? original.termino,
      duracaoMinutos: payload.duracaoMinutos,
      tipoParto: payload.tipoParto ?? original.tipoParto,
      leitegada: payload.leitegada ?? {
        nascidosVivos: l.nascidosVivos,
        natimortos: l.natimortos,
        mumificados: l.mumificados,
        inviaveis: l.inviaveis,
        mortosDuranteParto: l.mortosDuranteParto,
        pesoTotal: l.pesoTotal,
        pesoMedioNascimento: l.pesoMedioNascimento,
      },
      observacoes: payload.observacoes ?? original.observacoes,
    };
  }

  async listar(farmId, filtros) {
    return partoRepository.list(farmId, filtros);
  }

  async buscarPorId(farmId, partoId) {
    const parto = await partoRepository.findByFarmAndId(farmId, partoId);
    if (!parto) throw new AppError("Parto não encontrado", 404);
    return parto;
  }

  // Histórico reprodutivo da matriz + intervalo entre partos consecutivos
  async historicoMatriz(farmId, matrizId) {
    const historico = await partoRepository.historicoMatriz(farmId, matrizId);

    const intervalos = [];
    for (let i = 1; i < historico.length; i++) {
      const anterior = historico[i - 1];
      const atual = historico[i];
      const dias = Math.round((atual.inicio - anterior.inicio) / DIA_MS);
      intervalos.push({
        de: anterior._id,
        ate: atual._id,
        dataAnterior: anterior.inicio,
        dataAtual: atual.inicio,
        intervaloDias: dias,
      });
    }

    const totalNascidos = historico.reduce(
      (acc, p) => acc + p.leitegada.totalNascidos,
      0,
    );
    const resumo = {
      numeroDePartos: historico.length,
      totalLeitoesNascidos: totalNascidos,
      mediaLeitoesPorParto:
        historico.length > 0
          ? Number((totalNascidos / historico.length).toFixed(2))
          : null,
    };

    return { historico, intervalos, resumo };
  }
}

export default new PartoService();
