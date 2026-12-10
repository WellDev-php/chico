import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  signupController,
  loginController,
  forgotPasswordController,
  resetPasswordController,
  meController,
  demoController,
} from "../controllers/auth.controller.js";

const router = Router();

// Públicas
router.post("/signup", signupController);
router.post("/login", loginController);
// Entrada sem cadastro na granja de demonstração (só com DEMO_ENABLED=true)
router.post("/demo", demoController);
router.post("/forgot-password", forgotPasswordController);
router.post("/reset-password", resetPasswordController);

// Protegida — perfil do usuário logado
router.get("/me", authMiddleware, meController);

export default router;
