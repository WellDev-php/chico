import Baia from "../models/Baia.js";

// Escopado por `farm` em todo método. Sem exclusão física: "remover" é desativar.
class BaiaRepository {
  async create(data) {
    return Baia.create(data);
  }

  async findByFarmAndId(farmId, id) {
    return Baia.findOne({ _id: id, farm: farmId });
  }

  async findByFarmAndCodigo(farmId, codigo) {
    return Baia.findOne({ farm: farmId, codigo: codigo.toUpperCase() });
  }

  async list(farmId, { status, finalidade, setor, q, incluirInativas } = {}) {
    const filtro = { farm: farmId };
    if (!incluirInativas) filtro.ativa = true;
    if (status) filtro.status = status;
    if (finalidade) filtro.finalidade = finalidade;
    if (setor) filtro.setor = setor;
    if (q) {
      filtro.$or = [
        { codigo: new RegExp(q, "i") },
        { nome: new RegExp(q, "i") },
      ];
    }
    return Baia.find(filtro).sort({ codigo: 1 });
  }

  // Conta TODAS (inclusive inativas) para gerar código sem colidir com o índice
  async countByFarm(farmId) {
    return Baia.countDocuments({ farm: farmId });
  }

  // Ocupa vagas de forma ATÔMICA, garantindo na própria query:
  //  - baia ativa;
  //  - status que aceita animais (disponível/ocupada);
  //  - que a capacidade NÃO seja ultrapassada.
  // Retorna a baia atualizada, ou null se qualquer condição falhar.
  async ocuparVagas(farmId, baiaId, quantidade) {
    return Baia.findOneAndUpdate(
      {
        _id: baiaId,
        farm: farmId,
        ativa: true,
        status: { $in: ["disponivel", "ocupada"] },
        $expr: {
          $lte: [
            { $add: ["$quantidadeAtual", quantidade] },
            "$capacidadeMaxima",
          ],
        },
      },
      { $inc: { quantidadeAtual: quantidade }, $set: { status: "ocupada" } },
      { new: true },
    );
  }

  // Libera vagas atomicamente, sem deixar o efetivo negativo.
  async liberarVagas(farmId, baiaId, quantidade) {
    return Baia.findOneAndUpdate(
      { _id: baiaId, farm: farmId, quantidadeAtual: { $gte: quantidade } },
      { $inc: { quantidadeAtual: -quantidade } },
      { new: true },
    );
  }

  async save(doc) {
    return doc.save();
  }
}

export default new BaiaRepository();
