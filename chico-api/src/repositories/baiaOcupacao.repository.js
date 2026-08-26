import BaiaOcupacao from "../models/BaiaOcupacao.js";

// Histórico de ocupações. Cria e lê; a única "alteração" é encerrar uma
// ocupação (mudança de estado legítima, não exclusão).
class BaiaOcupacaoRepository {
  async create(data) {
    return BaiaOcupacao.create(data);
  }

  async findByFarmAndId(farmId, id) {
    return BaiaOcupacao.findOne({ _id: id, farm: farmId });
  }

  async listByBaia(farmId, baiaId) {
    return BaiaOcupacao.find({ farm: farmId, baia: baiaId })
      .sort({ dataEntrada: -1 })
      .populate("lote", "codigo nome fase")
      .populate("registradoPor", "name email");
  }

  // "Onde está o lote X agora?" — ocupações ativas do lote
  async findAtivasByLote(farmId, loteId) {
    return BaiaOcupacao.find({
      farm: farmId,
      lote: loteId,
      status: "ativa",
    }).populate("baia", "codigo nome setor");
  }

  async save(doc) {
    return doc.save();
  }
}

export default new BaiaOcupacaoRepository();
