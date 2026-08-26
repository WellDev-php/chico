import jwt from "jsonwebtoken";

import userRepository from "../repositories/user.repository.js";
import AppError from "../utils/appError.utils.js";

// IMPORTANTE: o projeto já referencia ../middlewares/authMiddleware.js em outras
// rotas. Esta é uma implementação de referência alinhada ao auth.service (mesmo
// payload do JWT). Reconcilie com a sua versão atual para não duplicar.
export const authMiddleware = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) {
      throw new AppError("Token de autenticação ausente", 401);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await userRepository.findById(decoded.id);
    if (!user || !user.isActive) {
      throw new AppError("Usuário não encontrado ou inativo", 401);
    }

    // Invalida tokens emitidos antes de uma troca de senha
    if (user.passwordChangedAfter(decoded.iat)) {
      throw new AppError(
        "Senha alterada recentemente. Faça login novamente.",
        401,
      );
    }

    req.user = user;
    // Base do isolamento multi-granja: o resto da API filtra por req.farmId
    req.farmId = String(user.farm);
    next();
  } catch (error) {
    const isJwtError =
      error.name === "JsonWebTokenError" || error.name === "TokenExpiredError";
    const status = isJwtError ? 401 : error.statusCode || 401;
    res.status(status).json({ success: false, message: error.message });
  }
};
