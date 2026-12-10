import mongoose from "mongoose";
import LoteMovimentacao from "../models/LoteMovimentacao.js";

// Livro-razão append-only: só cria e lê. Sem update, sem delete — o histórico
// de efetivo é imutável por princípio do domínio.
class LoteMovimentacaoRepository {
  async create(data) {
    return LoteMovimentacao.create(data);
  }

  async listByLote(farmId, loteId) {
    return LoteMovimentacao.find({ farm: farmId, lote: loteId })
      .sort({ data: 1, createdAt: 1 })
      .populate("registradoPor", "name email");
  }

  // Mortes da granja a partir de uma data, somadas por causa.
  async mortesPorCausa(farmId, desde) {
    return LoteMovimentacao.aggregate([
      {
        $match: {
          farm: new mongoose.Types.ObjectId(String(farmId)),
          tipo: "morte",
          data: { $gte: desde },
        },
      },
      {
        $group: {
          _id: { $ifNull: ["$causaMorte", "outra"] },
          quantidade: { $sum: { $abs: "$quantidade" } },
        },
      },
      { $sort: { quantidade: -1 } },
    ]);
  }
}

export default new LoteMovimentacaoRepository();
