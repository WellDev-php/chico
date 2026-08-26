import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/requireRole.middleware.js";
import {
  registrarVacinacaoController,
  listarVacinacoesController,
  reforcosPendentesController,
  historicoLoteVacinacaoController,
  historicoAnimalVacinacaoController,
  buscarVacinacaoController,
  cancelarVacinacaoController,
  corrigirVacinacaoController,
  aplicarReforcoController,
} from "../controllers/vacinacao.controller.js";

const router = Router();

router.use(authMiddleware);

// Leitura, histórico sanitário e alertas de reforço
router.get("/", listarVacinacoesController);
router.get("/reforcos-pendentes", reforcosPendentesController);
router.get("/lote/:loteId/historico", historicoLoteVacinacaoController);
router.get("/animal/:animalId/historico", historicoAnimalVacinacaoController);
router.get("/:id", buscarVacinacaoController);

// Registro e reforço — trabalhadores também aplicam vacinas
router.post(
  "/",
  requireRole("owner", "manager", "worker"),
  registrarVacinacaoController,
);
router.post(
  "/:id/reforco",
  requireRole("owner", "manager", "worker"),
  aplicarReforcoController,
);

// Cancelamento e correção preservam o histórico (sem edição nem DELETE)
router.patch(
  "/:id/cancelar",
  requireRole("owner", "manager"),
  cancelarVacinacaoController,
);
router.post(
  "/:id/corrigir",
  requireRole("owner", "manager"),
  corrigirVacinacaoController,
);

export default router;
