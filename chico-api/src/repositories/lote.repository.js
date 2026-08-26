import Lote from "../models/Lote.js";

// IMPORTANTE: este repository NÃO expõe exclusão física. "Remover" um lote é
// cancelá-lo (soft delete) via service. Todo método é escopado por `farm` —
// é a fronteira que impede vazamento entre granjas.
class LoteRepository {
  async create(data) {
    return Lote.create(data);
  }

  async findByFarmAndId(farmId, id, { populateOrigem = false } = {}) {
    const query = Lote.findOne({ _id: id, farm: farmId });
    if (populateOrigem) {
      query.populate("lotesOrigem", "codigo nome fase status");
    }
    return query;
  }

  async findByFarmAndCodigo(farmId, codigo) {
    return Lote.findOne({ farm: farmId, codigo: codigo.toUpperCase() });
  }

  async list(farmId, { status, fase, q } = {}) {
    const filtro = { farm: farmId };
    if (status) filtro.status = status;
    if (fase) filtro.fase = fase;
    if (q) {
      filtro.$or = [
        { codigo: new RegExp(q, "i") },
        { nome: new RegExp(q, "i") },
      ];
    }
    return Lote.find(filtro).sort({ createdAt: -1 });
  }

  async countByFarmAndFase(farmId, fase) {
    return Lote.countDocuments({ farm: farmId, fase });
  }

  async findDescendentes(farmId, loteId) {
    return Lote.find({ farm: farmId, lotesOrigem: loteId }).select(
      "codigo nome fase status lotesOrigem",
    );
  }

  // Aplica um delta de efetivo de forma ATÔMICA, garantindo na própria query:
  //  - que o lote pertence à granja;
  //  - que está ativo;
  //  - que o resultado não fica negativo (quando o delta é de saída).
  // Retorna o lote já atualizado, ou null se alguma condição falhar.
  async aplicarDelta(farmId, loteId, delta) {
    const filtro = { _id: loteId, farm: farmId, status: "ativo" };
    if (delta < 0) {
      filtro.quantidadeAtual = { $gte: -delta }; // impede ficar negativo
    }
    return Lote.findOneAndUpdate(
      filtro,
      { $inc: { quantidadeAtual: delta } },
      { new: true },
    );
  }

  async save(doc) {
    return doc.save();
  }
}

export default new LoteRepository();
