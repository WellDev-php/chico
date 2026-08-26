import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/requireRole.middleware.js";
import {
  registrarPesagemController,
  listarPesagensController,
  buscarPesagemController,
  historicoLoteController,
  historicoAnimalController,
  cancelarPesagemController,
  corrigirPesagemController,
} from "../controllers/pesagem.controller.js";

const router = Router();

router.use(authMiddleware);

// Leitura e histórico
router.get("/", listarPesagensController);
router.get("/lote/:loteId/historico", historicoLoteController);
router.get("/animal/:animalId/historico", historicoAnimalController);
router.get("/:id", buscarPesagemController);

// Registro de uma nova coleta — trabalhadores também podem pesar
router.post(
  "/",
  requireRole("owner", "manager", "worker"),
  registrarPesagemController,
);

// Cancelamento e correção preservam o histórico (não há edição nem DELETE)
router.patch(
  "/:id/cancelar",
  requireRole("owner", "manager"),
  cancelarPesagemController,
);
router.post(
  "/:id/corrigir",
  requireRole("owner", "manager"),
  corrigirPesagemController,
);

export default router;
