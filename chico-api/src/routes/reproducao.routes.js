import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/requireRole.middleware.js";
import {
  listarMatrizesController,
  cadastrarMatrizController,
  detalharMatrizController,
  saidaMatrizController,
  coberturaController,
  diagnosticoController,
  partosPrevistosController,
  desmameController,
} from "../controllers/reproducao.controller.js";

const router = Router();

router.use(authMiddleware);

// Matrizes
router.get("/matrizes", listarMatrizesController);
router.get("/matrizes/:id", detalharMatrizController);
router.post("/matrizes", requireRole("owner", "manager"), cadastrarMatrizController);
router.patch("/matrizes/:id/saida", requireRole("owner", "manager"), saidaMatrizController);

// Cobertura e diagnóstico: lançados por quem está no galpão de gestação
router.post("/matrizes/:id/coberturas", requireRole("owner", "manager", "worker"), coberturaController);
router.patch("/gestacoes/:id/diagnostico", requireRole("owner", "manager", "worker"), diagnosticoController);
router.get("/partos-previstos", partosPrevistosController);

// Desmame cria um lote de creche: decisão de gestão
router.post("/desmames", requireRole("owner", "manager"), desmameController);

export default router;
