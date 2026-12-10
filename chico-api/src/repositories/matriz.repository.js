import Matriz from "../models/Matriz.js";

class MatrizRepository {
  async create(data) {
    return Matriz.create(data);
  }

  async findByFarmAndId(farmId, id) {
    return Matriz.findOne({ _id: id, farm: farmId });
  }

  async findByFarmAndIdentificacao(farmId, identificacao) {
    return Matriz.findOne({ farm: farmId, identificacao: String(identificacao).trim().toUpperCase() });
  }

  async list(farmId, { status = "ativa" } = {}) {
    const filtro = { farm: farmId };
    if (status !== "todas") filtro.status = status;
    return Matriz.find(filtro).sort({ identificacao: 1 });
  }

  async save(doc) {
    return doc.save();
  }
}

export default new MatrizRepository();
