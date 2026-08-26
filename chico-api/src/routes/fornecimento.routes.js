import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/requireRole.middleware.js";
import {
  registrarFornecimentoController,
  listarFornecimentosController,
  buscarFornecimentoController,
  consumoLoteController,
  consumoBaiaController,
  consumoAnimalController,
  cancelarFornecimentoController,
  corrigirFornecimentoController,
} from "../controllers/fornecimento.controller.js";

const router = Router();

router.use(authMiddleware);

// Leitura e resumos de consumo
router.get("/", listarFornecimentosController);
router.get("/lote/:loteId/consumo", consumoLoteController);
router.get("/baia/:baiaId/consumo", consumoBaiaController);
router.get("/animal/:animalId/consumo", consumoAnimalController);
router.get("/:id", buscarFornecimentoController);

// Registro — trabalhadores também alimentam
router.post(
  "/",
  requireRole("owner", "manager", "worker"),
  registrarFornecimentoController,
);

// Cancelamento e correção preservam o histórico (sem edição nem DELETE)
router.patch(
  "/:id/cancelar",
  requireRole("owner", "manager"),
  cancelarFornecimentoController,
);
router.post(
  "/:id/corrigir",
  requireRole("owner", "manager"),
  corrigirFornecimentoController,
);

export default router;
