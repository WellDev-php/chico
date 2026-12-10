import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";

import authRoutes from "./routes/auth.routes.js";
import loteRoutes from "./routes/lote.routes.js";
import baiaRoutes from "./routes/baia.routes.js";
import pesagemRoutes from "./routes/pesagem.routes.js";
import vacinaRoutes from "./routes/vacinacao.routes.js";
import partoRoutes from "./routes/parto.routes.js";
import racaoRoutes from "./routes/racao.routes.js";
import fornecimentoRoutes from "./routes/fornecimento.routes.js";
import reproducaoRoutes from "./routes/reproducao.routes.js";

const app = express();

// Restrinja aos domínios conhecidos em produção via CORS_ORIGINS (lista separada por vírgula).
// Sem a variável definida, mantém "*" para não travar o desenvolvimento local.
const corsOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: corsOrigins.length ? corsOrigins : "*",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    optionsSuccessStatus: 200,
  }),
);

app.use(express.json());

// Healthcheck para hospedagem/monitoramento (não depende de autenticação).
app.get("/health", (req, res) => {
  res.json({ success: true, status: "ok" });
});

// Protege login/signup contra força bruta e enumeração por volume.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Muitas tentativas. Tente novamente mais tarde.",
  },
});

app.use("/auth/login", authLimiter);
app.use("/auth/signup", authLimiter);
app.use("/auth/demo", authLimiter);

app.use("/auth", authRoutes);
app.use("/lotes", loteRoutes);
app.use("/baias", baiaRoutes);
app.use("/pesagens", pesagemRoutes);
app.use("/vacinas", vacinaRoutes);
app.use("/partos", partoRoutes);
app.use("/racoes", racaoRoutes);
app.use("/reproducao", reproducaoRoutes);
app.use("/fornecimentos", fornecimentoRoutes);

// Rota não encontrada: mantém o contrato JSON da API em vez do 404 HTML padrão do Express.
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Rota não encontrada" });
});

// Handler de erro global: captura o que escapar dos try/catch dos controllers
// e qualquer erro de middleware (ex.: JSON malformado no body).
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({ success: false, message: "JSON inválido no corpo da requisição" });
  }
  console.error(err);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.isOperational ? err.message : "Erro interno do servidor",
  });
});

export default app;
