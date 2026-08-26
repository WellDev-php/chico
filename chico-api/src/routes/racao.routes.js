import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/requireRole.middleware.js";
import {
  cadastrarRacaoController,
  listarRacoesController,
  buscarRacaoController,
  atualizarRacaoController,
  desativarRacaoController,
} from "../controllers/racao.controller.js";

const router = Router();

router.use(authMiddleware);

// Leitura
router.get("/", listarRacoesController);
router.get("/:id", buscarRacaoController);

// Gestão do cadastro — owner/manager
router.post("/", requireRole("owner", "manager"), cadastrarRacaoController);
router.patch("/:id", requireRole("owner", "manager"), atualizarRacaoController);
router.patch(
  "/:id/desativar",
  requireRole("owner", "manager"),
  desativarRacaoController,
);

export default router;
