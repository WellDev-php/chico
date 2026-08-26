import AppError from "../utils/appError.utils.js";

// RBAC: restringe uma rota a papéis específicos.
// Uso: router.post("/algo", authMiddleware, requireRole("owner", "manager"), ctrl)
// Deve sempre vir DEPOIS do authMiddleware (depende de req.user).
export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res
        .status(401)
        .json({ success: false, message: "Não autenticado" });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Você não tem permissão para esta ação",
      });
    }
    next();
  };
};
