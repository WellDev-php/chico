import matrizRepository from "../repositories/matriz.repository.js";
import gestacaoRepository from "../repositories/gestacao.repository.js";
import partoRepository from "../repositories/parto.repository.js";
import loteService from "./lote.service.js";
import loteRepository from "../repositories/lote.repository.js";
import AppError from "../utils/appError.utils.js";
import { CATEGORIAS_MATRIZ } from "../models/Matriz.js";
import { DIAS_GESTACAO, TIPOS_COBERTURA } from "../models/Gestacao.js";

const DIA_MS = 86_400_000;
const diasEntre = (a, b) => Math.floor((new Date(b) - new Date(a)) / DIA_MS);
// Contagem regressiva arredondada: 2,9 dias para o parto aparece como 3.
const diasAte = (data) => Math.round((new Date(data) - Date.now()) / DIA_MS);

// Matrizes, coberturas e gestações. O parto continua no PartoService, que
// chama encerrarGestacaoPorParto() ao registrar o parto de uma matriz.
class ReproducaoService {
  async cadastrarMatriz(farmId, userId, { identificacao, categoria, raca, dataNascimento, observacoes } = {}) {
    if (!identificacao?.trim()) throw new AppError("Informe o brinco da matriz", 400);
    if (categoria && !CATEGORIAS_MATRIZ.includes(categoria)) {
      throw new AppError("Categoria inválida", 400);
    }
    const existente = await matrizRepository.findByFarmAndIdentificacao(farmId, identificacao);
    if (existente) throw new AppError(`Já existe uma matriz com o brinco ${existente.identificacao}`, 409);

    return matrizRepository.create({
      farm: farmId,
      identificacao: identificacao.trim().toUpperCase(),
      categoria: categoria || "leitoa",
      raca: raca || "",
      dataNascimento: dataNascimento ? new Date(dataNascimento) : null,
      observacoes: observacoes || "",
      registradoPor: userId,
    });
  }

  async _matriz(farmId, matrizId) {
    const matriz = await matrizRepository.findByFarmAndId(farmId, matrizId);
    if (!matriz) throw new AppError("Matriz não encontrada", 404);
    return matriz;
  }

  // Situação reprodutiva de cada matriz ativa, para a lista do app.
  async listarMatrizes(farmId, { status } = {}) {
    const [matrizes, abertas] = await Promise.all([
      matrizRepository.list(farmId, { status }),
      gestacaoRepository.listAbertasDaGranja(farmId),
    ]);
    const porMatriz = new Map(abertas.map((g) => [String(g.matriz?._id ?? g.matriz), g]));
    const agora = new Date();
    return matrizes.map((m) => {
      const g = porMatriz.get(String(m._id));
      return {
        ...m.toObject(),
        gestacao: g
          ? {
              _id: g._id,
              status: g.status,
              dataCobertura: g.dataCobertura,
              previsaoParto: g.previsaoParto,
              diasDeGestacao: diasEntre(g.dataCobertura, agora),
              diasParaParto: diasAte(g.previsaoParto),
            }
          : null,
      };
    });
  }

  async detalharMatriz(farmId, matrizId) {
    const matriz = await this._matriz(farmId, matrizId);
    const [gestacoes, partos] = await Promise.all([
      gestacaoRepository.listByMatriz(farmId, matrizId),
      partoRepository.historicoMatriz(farmId, matrizId),
    ]);
    const vivos = partos.map((p) => p.leitegada?.nascidosVivos ?? 0);
    return {
      matriz,
      gestacoes,
      partos,
      resumo: {
        partos: partos.length,
        mediaNascidosVivos: vivos.length
          ? Number((vivos.reduce((s, n) => s + n, 0) / vivos.length).toFixed(1))
          : null,
      },
    };
  }

  async registrarSaida(farmId, userId, matrizId, { tipo, motivo, data } = {}) {
    if (!["descartada", "morta"].includes(tipo)) {
      throw new AppError("Informe se a matriz foi descartada ou morreu", 400);
    }
    const matriz = await this._matriz(farmId, matrizId);
    if (matriz.status !== "ativa") throw new AppError("A matriz já saiu do plantel", 409);
    const aberta = await gestacaoRepository.findAbertaDaMatriz(farmId, matrizId);
    if (aberta) {
      aberta.status = tipo === "morta" ? "aborto" : "vazia";
      aberta.dataEncerramento = data ? new Date(data) : new Date();
      aberta.observacoes = `Encerrada pela saída da matriz (${tipo})`;
      await gestacaoRepository.save(aberta);
    }
    matriz.status = tipo;
    matriz.motivoSaida = motivo || null;
    matriz.dataSaida = data ? new Date(data) : new Date();
    await matrizRepository.save(matriz);
    return matriz;
  }

  // Cobertura (monta natural ou inseminação) abre uma gestação com previsão de parto.
  async registrarCobertura(farmId, userId, matrizId, { data, tipoCobertura, reprodutorIdentificacao, observacoes } = {}) {
    const matriz = await this._matriz(farmId, matrizId);
    if (matriz.status !== "ativa") throw new AppError("Matriz fora do plantel não pode ser coberta", 409);
    if (tipoCobertura && !TIPOS_COBERTURA.includes(tipoCobertura)) {
      throw new AppError("Tipo de cobertura inválido", 400);
    }
    const aberta = await gestacaoRepository.findAbertaDaMatriz(farmId, matrizId);
    if (aberta) {
      throw new AppError("A matriz já tem uma gestação em andamento; registre o diagnóstico antes", 409);
    }
    const dataCobertura = data ? new Date(data) : new Date();
    if (dataCobertura > new Date()) throw new AppError("A data da cobertura não pode ser futura", 400);

    return gestacaoRepository.create({
      farm: farmId,
      matriz: matriz._id,
      tipoCobertura: tipoCobertura || "inseminacao",
      reprodutorIdentificacao: reprodutorIdentificacao?.trim() || null,
      dataCobertura,
      previsaoParto: new Date(dataCobertura.getTime() + DIAS_GESTACAO * DIA_MS),
      status: "em_andamento",
      observacoes: observacoes || "",
      registradoPor: userId,
    });
  }

  // Diagnóstico de gestação: positivo confirma; negativo libera a matriz (repetiu cio).
  async diagnosticar(farmId, gestacaoId, { resultado, data } = {}) {
    if (!["positivo", "negativo", "aborto"].includes(resultado)) {
      throw new AppError("Resultado deve ser positivo, negativo ou aborto", 400);
    }
    const gestacao = await gestacaoRepository.findByFarmAndId(farmId, gestacaoId);
    if (!gestacao) throw new AppError("Gestação não encontrada", 404);
    if (!["em_andamento", "confirmada"].includes(gestacao.status)) {
      throw new AppError("Esta gestação já foi encerrada", 409);
    }
    if (resultado === "positivo" && gestacao.status === "confirmada") {
      throw new AppError("Gestação já confirmada", 409);
    }
    const quando = data ? new Date(data) : new Date();
    gestacao.dataDiagnostico = quando;
    if (resultado === "positivo") gestacao.status = "confirmada";
    else {
      gestacao.status = resultado === "negativo" ? "vazia" : "aborto";
      gestacao.dataEncerramento = quando;
    }
    return gestacaoRepository.save(gestacao);
  }

  // Partos previstos (gestações abertas) até N dias à frente, incluindo atrasados.
  async partosPrevistos(farmId, { dias = 7 } = {}) {
    const limite = new Date(Date.now() + Number(dias) * DIA_MS);
    const abertas = await gestacaoRepository.listAbertasDaGranja(farmId);
    return abertas
      .filter((g) => g.previsaoParto <= limite)
      .map((g) => ({
        gestacaoId: g._id,
        matriz: g.matriz,
        status: g.status,
        previsaoParto: g.previsaoParto,
        diasParaParto: diasAte(g.previsaoParto),
      }));
  }

  // Chamado pelo PartoService: o parto encerra a gestação aberta da matriz
  // e a leitoa passa a ser matriz.
  async encerrarGestacaoPorParto(farmId, matriz, parto) {
    const aberta = await gestacaoRepository.findAbertaDaMatriz(farmId, matriz._id);
    if (aberta) {
      aberta.status = "parida";
      aberta.parto = parto._id;
      aberta.dataEncerramento = parto.inicio;
      await gestacaoRepository.save(aberta);
    }
    if (matriz.categoria === "leitoa") {
      matriz.categoria = "matriz";
      await matrizRepository.save(matriz);
    }
    return aberta;
  }

  // Desmame: os leitões de uma ou mais leitegadas formam um lote de creche.
  // Idade média = dias entre o parto e o desmame; mortalidade na maternidade
  // = nascidos vivos que não chegaram ao desmame.
  async desmamar(farmId, userId, { partoIds, quantidade, pesoMedio, data, nome, codigo } = {}) {
    const ids = Array.isArray(partoIds) ? [...new Set(partoIds.map(String))] : [];
    if (!ids.length) throw new AppError("Escolha as leitegadas (partos) que serão desmamadas", 400);
    const desmamados = Number(quantidade);
    if (!Number.isInteger(desmamados) || desmamados <= 0) {
      throw new AppError("Informe quantos leitões foram desmamados", 400);
    }
    const peso = pesoMedio != null && pesoMedio !== "" ? Number(pesoMedio) : null;
    if (peso != null && !(peso > 0)) throw new AppError("Peso médio inválido", 400);

    const partos = await partoRepository.findManyByFarmAndIds(farmId, ids);
    if (partos.length !== ids.length) throw new AppError("Leitegada não encontrada nesta granja", 404);
    for (const p of partos) {
      if (p.status !== "ativa") throw new AppError("Há leitegada cancelada ou corrigida na seleção", 409);
      if (p.desmame) throw new AppError(`A leitegada da matriz ${p.matrizIdentificacao ?? ""} já foi desmamada`.replace("  ", " "), 409);
    }

    const dataDesmame = data ? new Date(data) : new Date();
    const nascidosVivos = partos.reduce((s, p) => s + (p.leitegada?.nascidosVivos ?? 0), 0);
    if (desmamados > nascidosVivos) {
      throw new AppError(`Desmamados (${desmamados}) não pode passar dos nascidos vivos (${nascidosVivos})`, 400);
    }
    if (partos.some((p) => p.inicio > dataDesmame)) {
      throw new AppError("O desmame não pode ser antes do parto", 400);
    }
    const idadeMediaDias = Math.round(
      partos.reduce((s, p) => s + diasEntre(p.inicio, dataDesmame), 0) / partos.length,
    );
    const mortalidadeMaternidadePct = Number((((nascidosVivos - desmamados) / nascidosVivos) * 100).toFixed(1));

    const lote = await loteService.criar(farmId, userId, {
      codigo,
      nome: nome?.trim() || `Creche — desmame ${dataDesmame.toLocaleDateString("pt-BR")}`,
      fase: "creche",
      origem: "nascimento",
      quantidadeInicial: desmamados,
      pesoMedioInicial: peso ?? 0,
      dataEntrada: dataDesmame,
      lotesOrigem: [...new Set(partos.map((p) => p.lote).filter(Boolean).map(String))],
    });

    lote.desmame = {
      data: dataDesmame,
      idadeMediaDias,
      nascidosVivos,
      desmamados,
      mortalidadeMaternidadePct,
      partos: partos.map((p) => p._id),
    };
    await loteRepository.save(lote);

    for (const p of partos) {
      p.desmame = { data: dataDesmame, lote: lote._id };
      await partoRepository.save(p);
    }
    return lote;
  }
}

export default new ReproducaoService();
