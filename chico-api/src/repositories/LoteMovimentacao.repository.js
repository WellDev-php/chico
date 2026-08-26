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
}

export default new LoteMovimentacaoRepository();
