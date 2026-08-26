import Racao from "../models/Racao.js";

class RacaoRepository {
  async create(data) {
    return Racao.create(data);
  }

  async findByFarmAndId(farmId, id) {
    return Racao.findOne({ _id: id, farm: farmId });
  }

  async findByFarmAndCodigo(farmId, codigo) {
    return Racao.findOne({ farm: farmId, codigo: codigo.toUpperCase() });
  }

  async findManyByIds(farmId, ids) {
    return Racao.find({ farm: farmId, _id: { $in: ids } }).select(
      "nome codigo",
    );
  }

  async list(farmId, { faseIndicada, fabricante, q, incluirInativas } = {}) {
    const filtro = { farm: farmId };
    if (!incluirInativas) filtro.ativa = true;
    if (faseIndicada) filtro.faseIndicada = faseIndicada;
    if (fabricante) filtro.fabricante = new RegExp(fabricante, "i");
    if (q) {
      filtro.$or = [
        { codigo: new RegExp(q, "i") },
        { nome: new RegExp(q, "i") },
      ];
    }
    return Racao.find(filtro).sort({ nome: 1 });
  }

  async countByFarm(farmId) {
    return Racao.countDocuments({ farm: farmId });
  }

  async save(doc) {
    return doc.save();
  }
}

export default new RacaoRepository();
