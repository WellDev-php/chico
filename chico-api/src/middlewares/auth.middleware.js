import jwt from "jsonwebtoken";

import userRepository from "../repositories/user.repository.js";
import AppError from "../utils/appError.utils.js";

// Valida o JWT (Bearer), carrega o usuário e injeta req.user e req.farmId.
// O payload do token é o mesmo emitido pelo auth.service.
export const authMiddleware = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) {
      throw new AppError("Token de autenticação ausente", 401);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await userRepository.findByIdForAuth(decoded.id);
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

    if (isJwtError) {
      return res
        .status(401)
        .json({ success: false, message: "Token inválido ou expirado" });
    }
    if (error.isOperational) {
      return res
        .status(error.statusCode)
        .json({ success: false, message: error.message });
    }

    // Falha inesperada (ex.: banco fora do ar) não é problema de credencial:
    // responde 500 sem vazar detalhes internos.
    console.error(error);
    res
      .status(500)
      .json({ success: false, message: "Erro interno do servidor" });
  }
};
