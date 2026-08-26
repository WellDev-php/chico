import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/requireRole.middleware.js";
import {
  criarLoteController,
  listarLotesController,
  buscarLoteController,
  listarMovimentacoesController,
  buscarLinhagemController,
  atualizarLoteController,
  finalizarLoteController,
  cancelarLoteController,
} from "../controllers/lote.controller.js";

const router = Router();

// Toda rota de lote exige autenticação (popula req.user e req.farmId)
router.use(authMiddleware);

// Leitura — qualquer membro autenticado da granja
router.get("/", listarLotesController);
router.get("/:id", buscarLoteController);
router.get("/:id/movimentacoes", listarMovimentacoesController);
router.get("/:id/linhagem", buscarLinhagemController);

// Escrita — restrita a owner/manager (ajuste os papéis conforme sua regra)
router.post("/", requireRole("owner", "manager"), criarLoteController);
router.patch("/:id", requireRole("owner", "manager"), atualizarLoteController);
router.patch(
  "/:id/finalizar",
  requireRole("owner", "manager"),
  finalizarLoteController,
);
router.patch(
  "/:id/cancelar",
  requireRole("owner", "manager"),
  cancelarLoteController,
);

// Sem DELETE: "remover" um lote é cancelá-lo (soft delete, histórico preservado).

export default router;
