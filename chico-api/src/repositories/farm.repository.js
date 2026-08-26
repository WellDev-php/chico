import Farm from "../models/Farm.js";

class FarmRepository {
  async create(data) {
    return Farm.create(data);
  }

  async findById(id) {
    return Farm.findById(id);
  }
}

export default new FarmRepository();
