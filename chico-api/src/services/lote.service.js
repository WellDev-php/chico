import loteRepository from "../repositories/lote.repository.js";
import movimentacaoRepository from "../repositories/LoteMovimentacao.repository.js";
import vacinacaoRepository from "../repositories/vacinacao.repository.js";
import fornecimentoRepository from "../repositories/fornecimento.repository.js";
import pesagemRepository from "../repositories/pesagem.repository.js";
import AppError from "../utils/appError.utils.js";
import {
  FASES_PRODUTIVAS,
  ORIGENS_ANIMAL,
  PREFIXO_FASE,
} from "../models/Lote.js";
import { CAUSAS_MORTE, TIPOS_MOVIMENTACAO } from "../models/LoteMovimentacao.js";

const MAX_PROFUNDIDADE_LINHAGEM = 20;
const DIA_MS = 86_400_000;
const umaCasa = (n) => Math.round(n * 10) / 10;
const ENTRADAS_EFETIVO = ["entrada_inicial", "entrada", "transferencia_entrada"];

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
    // Com Mongo em replica set, criação + genesis podem ir numa transação.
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
    // Regra: só lotes ativos podem ser cancelados (um lote finalizado já
    // encerrou seu ciclo).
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
  // Núcleo de toda movimentação de efetivo: aplica o delta atomicamente e
  // registra no livro-razão. As operações semânticas abaixo (morte, venda,
  // abate, entrada, ajuste, transferir) são a camada pública sobre este
  // método — cada uma decide o sinal do delta e o que é obrigatório para
  // aquele tipo de evento antes de chamá-lo.
  // -------------------------------------------------------------------------
  async registrarMovimentacao(
    farmId,
    userId,
    loteId,
    { tipo, quantidade, motivo, pesoMedioMomento, referencia, causaMorte } = {},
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
      causaMorte: causaMorte || null,
      referencia: referencia || undefined,
      registradoPor: userId,
    });

    return atualizado;
  }

  // -------------------------------------------------------------------------
  // Operações semânticas sobre registrarMovimentacao(). Cada uma valida o que
  // é específico daquele tipo de evento e força o sinal correto do delta —
  // quem chama a rota não escolhe se é entrada ou saída, o tipo já decide.
  // -------------------------------------------------------------------------

  // Causa da lista fechada (vira indicador); "motivo" guarda o detalhe.
  // Compatível com clientes antigos que só mandavam texto: vira "outra".
  async registrarMorte(farmId, userId, loteId, { quantidade, causa, motivo, referencia } = {}) {
    const causaFinal = causa || (motivo?.trim() ? "outra" : null);
    if (!causaFinal) {
      throw new AppError("Informe a causa da morte", 400);
    }
    if (!CAUSAS_MORTE.includes(causaFinal)) {
      throw new AppError("Causa da morte inválida", 400);
    }
    if (causaFinal === "outra" && !motivo?.trim()) {
      throw new AppError("Descreva a causa quando escolher \"outra\"", 400);
    }
    return this.registrarMovimentacao(farmId, userId, loteId, {
      tipo: "morte",
      quantidade: -Math.abs(Number(quantidade)),
      motivo,
      causaMorte: causaFinal,
      referencia,
    });
  }

  // Venda e abate ficam bloqueados enquanto o lote estiver em carência de
  // algum medicamento ou vacina aplicado nele.
  async _exigirForaDeCarencia(farmId, loteId) {
    const aplicacao = await vacinacaoRepository.carenciaAtivaLote(farmId, loteId);
    if (aplicacao) {
      const ate = aplicacao.liberadoParaAbateEm.toLocaleDateString("pt-BR");
      throw new AppError(
        `Lote em carência de ${aplicacao.vacina?.nome ?? "medicamento"} até ${ate}: venda e abate bloqueados`,
        409,
      );
    }
  }

  async registrarVenda(
    farmId,
    userId,
    loteId,
    { quantidade, motivo, pesoMedioMomento, referencia } = {},
  ) {
    await this._exigirForaDeCarencia(farmId, loteId);
    return this.registrarMovimentacao(farmId, userId, loteId, {
      tipo: "venda",
      quantidade: -Math.abs(Number(quantidade)),
      motivo,
      pesoMedioMomento,
      referencia,
    });
  }

  async registrarAbate(
    farmId,
    userId,
    loteId,
    { quantidade, motivo, pesoMedioMomento, referencia } = {},
  ) {
    await this._exigirForaDeCarencia(farmId, loteId);
    return this.registrarMovimentacao(farmId, userId, loteId, {
      tipo: "abate",
      quantidade: -Math.abs(Number(quantidade)),
      motivo,
      pesoMedioMomento,
      referencia,
    });
  }

  async registrarEntrada(
    farmId,
    userId,
    loteId,
    { quantidade, motivo, pesoMedioMomento, referencia } = {},
  ) {
    return this.registrarMovimentacao(farmId, userId, loteId, {
      tipo: "entrada",
      quantidade: Math.abs(Number(quantidade)),
      motivo,
      pesoMedioMomento,
      referencia,
    });
  }

  // Ajuste manual: única movimentação que aceita delta positivo OU negativo
  // fora de um evento zootécnico nomeado — por isso motivo é obrigatório
  // (é uma correção auditada, não um evento do dia a dia).
  async registrarAjuste(farmId, userId, loteId, { quantidade, motivo } = {}) {
    if (!motivo || !motivo.trim()) {
      throw new AppError(
        "Todo ajuste manual exige motivo — é uma correção auditada",
        400,
      );
    }
    return this.registrarMovimentacao(farmId, userId, loteId, {
      tipo: "ajuste",
      quantidade,
      motivo,
    });
  }

  // Transferência entre dois lotes DA MESMA GRANJA. É a única operação que
  // toca dois documentos Lote, então registrarMovimentacao() sozinho não
  // basta. Sem replica set/session no projeto ainda, aplicamos em duas
  // etapas com estorno manual se a segunda falhar — não é atômico de
  // verdade (existe uma janela de corrida entre as duas escritas). Se
  // precisar de garantia total, isso pede Mongo em replica set + transação.
  async transferir(
    farmId,
    userId,
    loteOrigemId,
    { loteDestinoId, quantidade, motivo } = {},
  ) {
    if (!loteDestinoId) {
      throw new AppError("Informe o lote de destino", 400);
    }
    if (String(loteDestinoId) === String(loteOrigemId)) {
      throw new AppError(
        "O lote de destino deve ser diferente do lote de origem",
        400,
      );
    }
    const qtd = Number(quantidade);
    if (!Number.isInteger(qtd) || qtd <= 0) {
      throw new AppError(
        "A quantidade transferida deve ser um inteiro maior que zero",
        400,
      );
    }

    const destino = await loteRepository.findByFarmAndId(farmId, loteDestinoId);
    if (!destino) {
      throw new AppError("Lote de destino não encontrado nesta granja", 404);
    }

    const origemAtualizado = await this.registrarMovimentacao(
      farmId,
      userId,
      loteOrigemId,
      {
        tipo: "transferencia_saida",
        quantidade: -qtd,
        motivo,
        referencia: { tipo: "lote", id: destino._id },
      },
    );

    try {
      const destinoAtualizado = await this.registrarMovimentacao(
        farmId,
        userId,
        loteDestinoId,
        {
          tipo: "transferencia_entrada",
          quantidade: qtd,
          motivo,
          referencia: { tipo: "lote", id: loteOrigemId },
        },
      );
      return { origem: origemAtualizado, destino: destinoAtualizado };
    } catch (error) {
      // Estorna a saída do lote de origem antes de propagar o erro.
      await loteRepository
        .aplicarDelta(farmId, loteOrigemId, qtd)
        .catch(() => {});
      await movimentacaoRepository
        .create({
          farm: farmId,
          lote: loteOrigemId,
          tipo: "ajuste",
          quantidade: qtd,
          quantidadeResultante: origemAtualizado.quantidadeAtual + qtd,
          motivo:
            "Estorno automático: falha ao concluir transferência para o lote de destino",
          registradoPor: userId,
        })
        .catch(() => {});
      throw new AppError(
        "Não foi possível concluir a transferência no lote de destino; a saída do lote de origem foi estornada.",
        error.statusCode || 500,
      );
    }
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

  // Indicadores zootécnicos do lote a partir do livro-razão, das pesagens e
  // da ração fornecida. Conversão alimentar = kg de ração / kg ganhos pelo
  // lote desde o alojamento (estimativa: ganho médio × animais atuais).
  async indicadores(farmId, loteId) {
    const lote = await loteRepository.findByFarmAndId(farmId, loteId);
    if (!lote) throw new AppError("Lote não encontrado", 404);

    const [movimentacoes, pesagens, racao, carencia] = await Promise.all([
      movimentacaoRepository.listByLote(farmId, loteId),
      pesagemRepository.historicoLote(farmId, loteId),
      fornecimentoRepository.consumoPorDestino(farmId, "lote", loteId),
      vacinacaoRepository.carenciaAtivaLote(farmId, loteId),
    ]);

    const entradas = movimentacoes
      .filter((m) => ENTRADAS_EFETIVO.includes(m.tipo))
      .reduce((s, m) => s + m.quantidade, 0);
    const mortesPorCausa = {};
    let mortes = 0;
    for (const m of movimentacoes.filter((m) => m.tipo === "morte")) {
      const causa = m.causaMorte || "outra";
      mortesPorCausa[causa] = (mortesPorCausa[causa] ?? 0) + Math.abs(m.quantidade);
      mortes += Math.abs(m.quantidade);
    }

    let gmdKg = null;
    if (pesagens.length >= 2) {
      const [a, b] = [pesagens.at(-2), pesagens.at(-1)];
      const dias = Math.round((new Date(b.data) - new Date(a.data)) / DIA_MS);
      if (dias > 0) gmdKg = Number(((b.pesoMedio - a.pesoMedio) / dias).toFixed(3));
    }

    const racaoKg = racao.reduce((s, r) => s + r.totalFornecido, 0);
    const ganhoKg =
      (lote.pesoMedioAtual - lote.pesoMedioInicial) * (lote.quantidadeAtual || 0);
    const conversaoAlimentar =
      racaoKg > 0 && ganhoKg > 0 ? Number((racaoKg / ganhoKg).toFixed(2)) : null;

    return {
      diasDeAlojamento: lote.diasDePermanencia(),
      animaisAlojados: entradas,
      mortes,
      mortalidadePct: entradas > 0 ? umaCasa((mortes / entradas) * 100) : null,
      mortesPorCausa,
      gmdKg,
      racaoFornecidaKg: Number(racaoKg.toFixed(1)),
      ganhoDePesoKg: ganhoKg > 0 ? Number(ganhoKg.toFixed(1)) : null,
      conversaoAlimentar,
      carencia: carencia
        ? { ate: carencia.liberadoParaAbateEm, produto: carencia.vacina?.nome ?? null }
        : null,
    };
  }

  // Mortalidade da granja nos últimos N dias, por causa.
  async mortalidadeGranja(farmId, { dias = 30 } = {}) {
    const periodo = Math.min(Math.max(Number(dias) || 30, 1), 365);
    const desde = new Date(Date.now() - periodo * DIA_MS);
    const [porCausa, ativos] = await Promise.all([
      movimentacaoRepository.mortesPorCausa(farmId, desde),
      loteRepository.list(farmId, { status: "ativo" }),
    ]);
    const mortes = porCausa.reduce((s, c) => s + c.quantidade, 0);
    const plantel = ativos.reduce((s, l) => s + (l.quantidadeAtual || 0), 0);
    return {
      dias: periodo,
      mortes,
      // Aproximação: mortes sobre o plantel atual somado às mortes do período
      mortalidadePct: plantel + mortes > 0 ? umaCasa((mortes / (plantel + mortes)) * 100) : null,
      porCausa: porCausa.map((c) => ({ causa: c._id, quantidade: c.quantidade })),
    };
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
