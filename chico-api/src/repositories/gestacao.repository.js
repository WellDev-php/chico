import Gestacao, { STATUS_GESTACAO_ABERTA } from "../models/Gestacao.js";

class GestacaoRepository {
  async create(data) {
    return Gestacao.create(data);
  }

  async findByFarmAndId(farmId, id) {
    return Gestacao.findOne({ _id: id, farm: farmId });
  }

  async findAbertaDaMatriz(farmId, matrizId) {
    return Gestacao.findOne({
      farm: farmId,
      matriz: matrizId,
      status: { $in: STATUS_GESTACAO_ABERTA },
    }).sort({ dataCobertura: -1 });
  }

  async listAbertasDaGranja(farmId) {
    return Gestacao.find({ farm: farmId, status: { $in: STATUS_GESTACAO_ABERTA } })
      .sort({ previsaoParto: 1 })
      .populate("matriz", "identificacao categoria");
  }

  async listByMatriz(farmId, matrizId) {
    return Gestacao.find({ farm: farmId, matriz: matrizId }).sort({ dataCobertura: -1 });
  }

  async save(doc) {
    return doc.save();
  }
}

export default new GestacaoRepository();
