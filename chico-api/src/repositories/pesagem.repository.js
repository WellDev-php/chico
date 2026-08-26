import Pesagem from "../models/Pesagem.js";

// Append-only e escopado por `farm`. Sem exclusão física: o que existe é
// cancelar (status) ou corrigir (nova pesagem). Nada de update destrutivo.
class PesagemRepository {
  async create(data) {
    return Pesagem.create(data);
  }

  async findByFarmAndId(farmId, id) {
    return Pesagem.findOne({ _id: id, farm: farmId });
  }

  async list(farmId, filtros = {}) {
    const { tipo, fase, lote, animal, baia, status, dataInicio, dataFim } =
      filtros;

    const filtro = { farm: farmId };
    if (tipo) filtro.tipo = tipo;
    if (fase) filtro.fase = fase;
    if (lote) filtro.lote = lote;
    if (animal) filtro.animal = animal;
    if (baia) filtro.baia = baia;
    if (status) filtro.status = status;
    if (dataInicio || dataFim) {
      filtro.data = {};
      if (dataInicio) filtro.data.$gte = new Date(dataInicio);
      if (dataFim) filtro.data.$lte = new Date(dataFim);
    }

    return Pesagem.find(filtro)
      .sort({ data: -1 })
      .populate("responsavel", "name email");
  }

  // Histórico cronológico (ascendente) de pesagens ATIVAS de um lote
  async historicoLote(farmId, loteId) {
    return Pesagem.find({ farm: farmId, lote: loteId, status: "ativa" }).sort({
      data: 1,
    });
  }

  // Histórico cronológico (ascendente) de pesagens ATIVAS de um animal
  async historicoAnimal(farmId, animalId) {
    return Pesagem.find({
      farm: farmId,
      animal: animalId,
      status: "ativa",
    }).sort({ data: 1 });
  }

  // Última pesagem ativa de um lote — usada para sincronizar o peso do lote
  async ultimaAtivaLote(farmId, loteId) {
    return Pesagem.findOne({
      farm: farmId,
      lote: loteId,
      tipo: "lote",
      status: "ativa",
    }).sort({ data: -1 });
  }

  async save(doc) {
    return doc.save();
  }
}

export default new PesagemRepository();
