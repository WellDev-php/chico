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
  registrarMorteController,
  registrarVendaController,
  registrarAbateController,
  registrarEntradaController,
  registrarAjusteController,
  registrarTransferenciaController,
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

// Movimentação de efetivo — cada uma é um POST que anexa ao livro-razão.
// Morte é liberada pro worker: quem faz a ronda diária é quem encontra o
// animal morto. As demais têm impacto financeiro/estratégico e ficam
// restritas a owner/manager — ajuste conforme sua regra real.
router.post(
  "/:id/movimentacoes/morte",
  requireRole("owner", "manager", "worker"),
  registrarMorteController,
);
router.post(
  "/:id/movimentacoes/venda",
  requireRole("owner", "manager"),
  registrarVendaController,
);
router.post(
  "/:id/movimentacoes/abate",
  requireRole("owner", "manager"),
  registrarAbateController,
);
router.post(
  "/:id/movimentacoes/entrada",
  requireRole("owner", "manager"),
  registrarEntradaController,
);
router.post(
  "/:id/movimentacoes/ajuste",
  requireRole("owner", "manager"),
  registrarAjusteController,
);
// Transferência é escopada no lote de ORIGEM (:id); o destino vem no corpo.
router.post(
  "/:id/movimentacoes/transferencia",
  requireRole("owner", "manager"),
  registrarTransferenciaController,
);

// Sem DELETE: "remover" um lote é cancelá-lo (soft delete, histórico preservado).

export default router;
