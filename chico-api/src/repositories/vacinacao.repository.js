import Vacinacao from "../models/Vacinacao.js";

// Append-only e escopado por `farm`. Sem exclusão física: cancelar (status) ou
// corrigir (nova vacinação). Nada de update destrutivo.
class VacinacaoRepository {
  async create(data) {
    return Vacinacao.create(data);
  }

  async findByFarmAndId(farmId, id) {
    return Vacinacao.findOne({ _id: id, farm: farmId });
  }

  async list(farmId, filtros = {}) {
    const {
      alvo,
      tipo,
      lote,
      animal,
      baia,
      status,
      vacina,
      situacaoReforco,
      dataInicio,
      dataFim,
    } = filtros;

    const filtro = { farm: farmId };
    if (alvo) filtro.alvo = alvo;
    if (tipo) filtro.tipo = tipo;
    if (lote) filtro.lote = lote;
    if (animal) filtro.animal = animal;
    if (baia) filtro.baia = baia;
    if (status) filtro.status = status;
    if (vacina) filtro["vacina.nome"] = new RegExp(vacina, "i");
    if (situacaoReforco) filtro["reforco.situacao"] = situacaoReforco;
    if (dataInicio || dataFim) {
      filtro.data = {};
      if (dataInicio) filtro.data.$gte = new Date(dataInicio);
      if (dataFim) filtro.data.$lte = new Date(dataFim);
    }

    return Vacinacao.find(filtro)
      .sort({ data: -1 })
      .populate("responsavel", "name email");
  }

  async historicoLote(farmId, loteId) {
    return Vacinacao.find({ farm: farmId, lote: loteId, status: "ativa" }).sort(
      {
        data: 1,
      },
    );
  }

  async historicoAnimal(farmId, animalId) {
    return Vacinacao.find({
      farm: farmId,
      animal: animalId,
      status: "ativa",
    }).sort({ data: 1 });
  }

  // Reforços pendentes (base de alertas/agenda). `ate` limita pela data prevista.
  async reforcosPendentes(farmId, ate) {
    const filtro = {
      farm: farmId,
      status: "ativa",
      "reforco.situacao": "pendente",
    };
    if (ate) filtro["reforco.dataPrevista"] = { $lte: new Date(ate) };
    return Vacinacao.find(filtro)
      .sort({ "reforco.dataPrevista": 1 })
      .populate("lote", "codigo nome fase");
  }

  // Aplicação ativa que ainda segura o lote em carência (a que libera por último).
  async carenciaAtivaLote(farmId, loteId, agora = new Date()) {
    return Vacinacao.findOne({
      farm: farmId,
      lote: loteId,
      status: "ativa",
      liberadoParaAbateEm: { $gt: agora },
    }).sort({ liberadoParaAbateEm: -1 });
  }

  async save(doc) {
    return doc.save();
  }
}

export default new VacinacaoRepository();
