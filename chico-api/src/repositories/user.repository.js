import User from "../models/User.js";

class UserRepository {
  async create(data) {
    return User.create(data);
  }

  // Por padrão a senha não vem (select:false). withPassword força o select.
  async findByEmail(email, { withPassword = false } = {}) {
    const query = User.findOne({ email: email.toLowerCase() });
    if (withPassword) query.select("+password");
    return query;
  }

  async findById(id) {
    return User.findById(id);
  }

  // Para o authMiddleware: passwordChangedAt é select:false e, sem ele,
  // passwordChangedAfter() sempre retornaria false (tokens antigos seguiriam válidos).
  async findByIdForAuth(id) {
    return User.findById(id).select("+passwordChangedAt");
  }

  // Busca por reset token (já hasheado) e que ainda não expirou
  async findByResetToken(hashedToken) {
    return User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    }).select("+passwordResetToken +passwordResetExpires");
  }

  async existsByEmail(email) {
    return User.exists({ email: email.toLowerCase() });
  }

  // Persiste um documento já carregado (ex.: após gerar reset token)
  async save(doc) {
    return doc.save();
  }
}

export default new UserRepository();
