import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/requireRole.middleware.js";
import {
  criarBaiaController,
  listarBaiasController,
  buscarBaiaController,
  listarOcupacoesController,
  atualizarBaiaController,
  limpezaBaiaController,
  manutencaoBaiaController,
  interditarBaiaController,
  liberarBaiaController,
  desativarBaiaController,
  alojarLoteController,
  encerrarOcupacaoController,
} from "../controllers/baia.controller.js";

const router = Router();

router.use(authMiddleware);

// Leitura — qualquer membro autenticado da granja
router.get("/", listarBaiasController);
router.get("/:id", buscarBaiaController);
router.get("/:id/ocupacoes", listarOcupacoesController);

// Cadastro e metadados
router.post("/", requireRole("owner", "manager"), criarBaiaController);
router.patch("/:id", requireRole("owner", "manager"), atualizarBaiaController);

// Transições de status operacional
router.patch(
  "/:id/limpeza",
  requireRole("owner", "manager"),
  limpezaBaiaController,
);
router.patch(
  "/:id/manutencao",
  requireRole("owner", "manager"),
  manutencaoBaiaController,
);
router.patch(
  "/:id/interditar",
  requireRole("owner", "manager"),
  interditarBaiaController,
);
router.patch(
  "/:id/liberar",
  requireRole("owner", "manager"),
  liberarBaiaController,
);

// Desativação (soft delete) — não há DELETE físico
router.patch(
  "/:id/desativar",
  requireRole("owner", "manager"),
  desativarBaiaController,
);

// Ocupação (integração com Lotes)
router.post(
  "/:id/ocupacoes",
  requireRole("owner", "manager"),
  alojarLoteController,
);
router.patch(
  "/:id/ocupacoes/:ocupacaoId/encerrar",
  requireRole("owner", "manager"),
  encerrarOcupacaoController,
);

export default router;
