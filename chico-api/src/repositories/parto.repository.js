import Parto from "../models/Parto.js";

// Append-only e escopado por `farm`. Sem exclusão física: cancelar (status) ou
// corrigir (novo parto). Nada de update destrutivo.
class PartoRepository {
  async create(data) {
    return Parto.create(data);
  }

  async findByFarmAndId(farmId, id) {
    return Parto.findOne({ _id: id, farm: farmId });
  }

  async list(farmId, filtros = {}) {
    const { matriz, tipoParto, baia, lote, status, dataInicio, dataFim } =
      filtros;

    const filtro = { farm: farmId };
    if (matriz) filtro.matriz = matriz;
    if (tipoParto) filtro.tipoParto = tipoParto;
    if (baia) filtro.baia = baia;
    if (lote) filtro.lote = lote;
    if (status) filtro.status = status;
    if (dataInicio || dataFim) {
      filtro.inicio = {};
      if (dataInicio) filtro.inicio.$gte = new Date(dataInicio);
      if (dataFim) filtro.inicio.$lte = new Date(dataFim);
    }

    return Parto.find(filtro)
      .sort({ inicio: -1 })
      .populate("responsavel", "name email");
  }

  // Histórico reprodutivo (cronológico) de partos ativos de uma matriz
  async historicoMatriz(farmId, matrizId) {
    return Parto.find({ farm: farmId, matriz: matrizId, status: "ativa" }).sort(
      {
        inicio: 1,
      },
    );
  }

  async findManyByFarmAndIds(farmId, ids) {
    return Parto.find({ farm: farmId, _id: { $in: ids } });
  }

  async save(doc) {
    return doc.save();
  }
}

export default new PartoRepository();
