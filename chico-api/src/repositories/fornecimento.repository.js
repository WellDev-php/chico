import mongoose from "mongoose";
import Fornecimento from "../models/Fornecimento.js";

const oid = (v) => new mongoose.Types.ObjectId(String(v));

// Append-only e escopado por `farm`. Sem exclusão física.
class FornecimentoRepository {
  async create(data) {
    return Fornecimento.create(data);
  }

  async findByFarmAndId(farmId, id) {
    return Fornecimento.findOne({ _id: id, farm: farmId });
  }

  async list(farmId, filtros = {}) {
    const { destino, racao, lote, baia, animal, status, dataInicio, dataFim } =
      filtros;

    const filtro = { farm: farmId };
    if (destino) filtro.destino = destino;
    if (racao) filtro.racao = racao;
    if (lote) filtro.lote = lote;
    if (baia) filtro.baia = baia;
    if (animal) filtro.animal = animal;
    if (status) filtro.status = status;
    if (dataInicio || dataFim) {
      filtro.data = {};
      if (dataInicio) filtro.data.$gte = new Date(dataInicio);
      if (dataFim) filtro.data.$lte = new Date(dataFim);
    }

    return Fornecimento.find(filtro)
      .sort({ data: -1 })
      .populate("racao", "nome codigo")
      .populate("responsavel", "name email");
  }

  // Consumo agregado por ração para um destino (lote/baia/animal), só ativos.
  async consumoPorDestino(farmId, campo, id, { dataInicio, dataFim } = {}) {
    const match = {
      farm: oid(farmId),
      [campo]: oid(id),
      status: "ativa",
    };
    if (dataInicio || dataFim) {
      match.data = {};
      if (dataInicio) match.data.$gte = new Date(dataInicio);
      if (dataFim) match.data.$lte = new Date(dataFim);
    }

    return Fornecimento.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$racao",
          totalFornecido: { $sum: "$quantidadeFornecida" },
          totalConsumoEfetivo: {
            $sum: { $ifNull: ["$consumo.consumoEfetivo", 0] },
          },
          totalCusto: { $sum: { $ifNull: ["$custoEstimado", 0] } },
          registros: { $sum: 1 },
        },
      },
      { $sort: { totalFornecido: -1 } },
    ]);
  }

  async save(doc) {
    return doc.save();
  }
}

export default new FornecimentoRepository();
