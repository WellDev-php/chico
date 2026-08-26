import pesagemRepository from "../repositories/pesagem.repository.js";
import loteRepository from "../repositories/lote.repository.js";
import baiaRepository from "../repositories/baia.repository.js";
import loteService from "./lote.service.js";
import AppError from "../utils/appError.utils.js";
import { TIPOS_PESAGEM, FASES_PESAGEM } from "../models/Pesagem.js";

const arredondar = (n) => Number(Number(n).toFixed(3));

class PesagemService {
  // Monta e valida os dados de uma pesagem (reutilizado por registrar e corrigir).
  // NÃO sincroniza o lote — isso fica a cargo de quem chama.
  async _construir(farmId, userId, payload, { corrigePesagem = null } = {}) {
    const {
      tipo,
      fase,
      loteId,
      animalId,
      animalIdentificacao,
      baiaId,
      data,
      equipamento,
      observacoes,
      amostras,
    } = payload;

    if (!TIPOS_PESAGEM.includes(tipo)) {
      throw new AppError("Tipo de pesagem inválido (lote ou individual)", 400);
    }
    if (!FASES_PESAGEM.includes(fase)) {
      throw new AppError("Fase da pesagem inválida", 400);
    }

    // Valida o lote (obrigatório no tipo lote; opcional como contexto no individual)
    let lote = null;
    if (loteId) {
      lote = await loteRepository.findByFarmAndId(farmId, loteId);
      if (!lote) throw new AppError("Lote não encontrado nesta granja", 404);
    }
    // Valida a baia (sempre opcional)
    if (baiaId) {
      const baia = await baiaRepository.findByFarmAndId(farmId, baiaId);
      if (!baia) throw new AppError("Baia não encontrada nesta granja", 404);
    }

    let quantidade;
    let pesoTotal;
    let pesoMedio;
    let amostrasFinal;

    if (tipo === "lote") {
      if (!lote) {
        throw new AppError("Pesagem por lote exige um lote válido", 400);
      }

      // Se vierem amostras, derivamos os agregados delas (base de uniformidade)
      if (Array.isArray(amostras) && amostras.length > 0) {
        if (amostras.some((p) => !(Number(p) > 0))) {
          throw new AppError("Há amostras de peso inválidas", 400);
        }
        amostrasFinal = amostras.map(Number);
        quantidade = amostrasFinal.length;
        pesoTotal = amostrasFinal.reduce((a, b) => a + b, 0);
        pesoMedio = pesoTotal / quantidade;
      } else {
        quantidade = Number(payload.quantidadeAnimaisPesados);
        pesoTotal = Number(payload.pesoTotal);
        if (!Number.isInteger(quantidade) || quantidade < 1) {
          throw new AppError(
            "Informe uma quantidade de animais pesados (inteiro ≥ 1)",
            400,
          );
        }
        if (!(pesoTotal > 0)) {
          throw new AppError("Informe um peso total maior que zero", 400);
        }
        // Peso médio: informado ou calculado automaticamente
        pesoMedio =
          payload.pesoMedio != null
            ? Number(payload.pesoMedio)
            : pesoTotal / quantidade;
      }
    } else {
      // individual
      if (!animalId && !animalIdentificacao) {
        throw new AppError(
          "Pesagem individual exige o animal (id ou identificação)",
          400,
        );
      }
      const peso = Number(payload.peso ?? payload.pesoTotal);
      if (!(peso > 0)) {
        throw new AppError("Informe o peso do animal (maior que zero)", 400);
      }
      quantidade = 1;
      pesoTotal = peso;
      pesoMedio = peso;
    }

    const pesagem = await pesagemRepository.create({
      farm: farmId,
      data: data ? new Date(data) : new Date(),
      tipo,
      fase,
      lote: lote?._id || null,
      animal: animalId || null,
      animalIdentificacao: animalIdentificacao || null,
      baia: baiaId || null,
      quantidadeAnimaisPesados: quantidade,
      pesoTotal: arredondar(pesoTotal),
      pesoMedio: arredondar(pesoMedio),
      amostras: amostrasFinal,
      responsavel: userId,
      equipamento: equipamento || null,
      observacoes: observacoes || "",
      status: "ativa",
      corrigePesagem,
    });

    return pesagem;
  }

  // Mantém Lote.pesoMedioAtual coerente com a ÚLTIMA pesagem ativa do histórico.
  // A fonte de verdade é o histórico; o campo no lote é só um cache.
  async _sincronizarPesoLote(farmId, loteId) {
    if (!loteId) return;
    const lote = await loteRepository.findByFarmAndId(farmId, loteId);
    if (!lote || lote.status !== "ativo") return; // só lotes ativos
    const ultima = await pesagemRepository.ultimaAtivaLote(farmId, loteId);
    if (ultima) {
      await loteService.atualizarPesoMedio(farmId, loteId, ultima.pesoMedio);
    }
  }

  async registrar(farmId, userId, payload) {
    const pesagem = await this._construir(farmId, userId, payload);
    if (pesagem.tipo === "lote") {
      await this._sincronizarPesoLote(farmId, pesagem.lote);
    }
    return pesagem;
  }

  async cancelar(farmId, userId, pesagemId, { motivo } = {}) {
    const pesagem = await pesagemRepository.findByFarmAndId(farmId, pesagemId);
    if (!pesagem) throw new AppError("Pesagem não encontrada", 404);
    if (pesagem.status !== "ativa") {
      throw new AppError("Apenas pesagens ativas podem ser canceladas", 409);
    }
    pesagem.status = "cancelada";
    pesagem.motivoCancelamento = motivo || null;
    pesagem.canceladaPor = userId;
    await pesagemRepository.save(pesagem);

    if (pesagem.tipo === "lote") {
      await this._sincronizarPesoLote(farmId, pesagem.lote);
    }
    return pesagem;
  }

  // Correção = nova pesagem (preserva a original como "corrigida").
  async corrigir(farmId, userId, pesagemId, payload) {
    const original = await pesagemRepository.findByFarmAndId(farmId, pesagemId);
    if (!original) throw new AppError("Pesagem não encontrada", 404);
    if (original.status !== "ativa") {
      throw new AppError("Apenas pesagens ativas podem ser corrigidas", 409);
    }

    // O contexto da original é o padrão; o payload sobrescreve o que for enviado.
    const dadosCorrecao = {
      tipo: payload.tipo ?? original.tipo,
      fase: payload.fase ?? original.fase,
      loteId: payload.loteId ?? original.lote?.toString() ?? null,
      animalId: payload.animalId ?? original.animal?.toString() ?? null,
      animalIdentificacao:
        payload.animalIdentificacao ?? original.animalIdentificacao,
      baiaId: payload.baiaId ?? original.baia?.toString() ?? null,
      data: payload.data ?? original.data,
      equipamento: payload.equipamento ?? original.equipamento,
      observacoes: payload.observacoes ?? original.observacoes,
      amostras: payload.amostras,
      quantidadeAnimaisPesados: payload.quantidadeAnimaisPesados,
      pesoTotal: payload.pesoTotal,
      pesoMedio: payload.pesoMedio,
      peso: payload.peso,
    };

    const correcao = await this._construir(farmId, userId, dadosCorrecao, {
      corrigePesagem: original._id,
    });

    original.status = "corrigida";
    original.corrigidaPor = userId;
    await pesagemRepository.save(original);

    if (correcao.tipo === "lote" || original.tipo === "lote") {
      await this._sincronizarPesoLote(farmId, correcao.lote || original.lote);
    }

    return { original, correcao };
  }

  async listar(farmId, filtros) {
    return pesagemRepository.list(farmId, filtros);
  }

  async buscarPorId(farmId, pesagemId) {
    const pesagem = await pesagemRepository.findByFarmAndId(farmId, pesagemId);
    if (!pesagem) throw new AppError("Pesagem não encontrada", 404);
    return pesagem;
  }

  async historicoLote(farmId, loteId) {
    const lote = await loteRepository.findByFarmAndId(farmId, loteId);
    if (!lote) throw new AppError("Lote não encontrado", 404);
    const historico = await pesagemRepository.historicoLote(farmId, loteId);
    return { historico, evolucao: this._calcularEvolucao(historico) };
  }

  async historicoAnimal(farmId, animalId) {
    const historico = await pesagemRepository.historicoAnimal(farmId, animalId);
    return { historico, evolucao: this._calcularEvolucao(historico) };
  }

  // Diferenças consecutivas: ganho de peso e GMD entre pesagens (curva de crescimento)
  _calcularEvolucao(pesagens) {
    const evolucao = [];
    for (let i = 1; i < pesagens.length; i++) {
      const anterior = pesagens[i - 1];
      const atual = pesagens[i];
      const dias = Math.max(
        0,
        Math.round((atual.data - anterior.data) / 86_400_000),
      );
      const ganho = arredondar(atual.pesoMedio - anterior.pesoMedio);
      evolucao.push({
        de: anterior._id,
        ate: atual._id,
        dataInicial: anterior.data,
        dataFinal: atual.data,
        dias,
        ganhoPesoMedio: ganho,
        gmdKg: dias > 0 ? arredondar(ganho / dias) : null,
      });
    }
    return evolucao;
  }
}

export default new PesagemService();
