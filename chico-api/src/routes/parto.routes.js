import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/requireRole.middleware.js";
import {
  registrarPartoController,
  listarPartosController,
  historicoMatrizController,
  buscarPartoController,
  cancelarPartoController,
  corrigirPartoController,
} from "../controllers/parto.controller.js";

const router = Router();

router.use(authMiddleware);

// Leitura e histórico reprodutivo
router.get("/", listarPartosController);
router.get("/matriz/:matrizId/historico", historicoMatrizController);
router.get("/:id", buscarPartoController);

// Registro — quem acompanha o parto também lança
router.post(
  "/",
  requireRole("owner", "manager", "worker"),
  registrarPartoController,
);

// Cancelamento e correção preservam o histórico (sem edição nem DELETE)
router.patch(
  "/:id/cancelar",
  requireRole("owner", "manager"),
  cancelarPartoController,
);
router.post(
  "/:id/corrigir",
  requireRole("owner", "manager"),
  corrigirPartoController,
);

export default router;
