import ReproducaoService from "../services/reproducao.service.js";

// Erro operacional devolve a mensagem; inesperado vira 500 genérico.
const tratarErro = (res, error) => {
  if (!error.isOperational) console.error(error);
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.isOperational ? error.message : "Erro interno do servidor",
  });
};

const responder = (status, fn) => async (req, res) => {
  try {
    const data = await fn(req);
    res.status(status).json({ success: true, data });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const listarMatrizesController = responder(200, (req) =>
  ReproducaoService.listarMatrizes(req.farmId, { status: req.query.status }),
);
export const cadastrarMatrizController = responder(201, (req) =>
  ReproducaoService.cadastrarMatriz(req.farmId, req.user._id, req.body),
);
export const detalharMatrizController = responder(200, (req) =>
  ReproducaoService.detalharMatriz(req.farmId, req.params.id),
);
export const saidaMatrizController = responder(200, (req) =>
  ReproducaoService.registrarSaida(req.farmId, req.user._id, req.params.id, req.body),
);
export const coberturaController = responder(201, (req) =>
  ReproducaoService.registrarCobertura(req.farmId, req.user._id, req.params.id, req.body),
);
export const diagnosticoController = responder(200, (req) =>
  ReproducaoService.diagnosticar(req.farmId, req.params.id, req.body),
);
export const partosPrevistosController = responder(200, (req) =>
  ReproducaoService.partosPrevistos(req.farmId, { dias: req.query.dias ?? 7 }),
);
export const desmameController = responder(201, (req) =>
  ReproducaoService.desmamar(req.farmId, req.user._id, req.body),
);
