import RacaoService from "../services/racao.service.js";

const tratarErro = (res, error) =>
  res
    .status(error.statusCode || 500)
    .json({ success: false, message: error.message });

export const cadastrarRacaoController = async (req, res) => {
  try {
    const racao = await RacaoService.cadastrar(
      req.farmId,
      req.user._id,
      req.body,
    );
    res.status(201).json({ success: true, data: racao });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const listarRacoesController = async (req, res) => {
  try {
    const racoes = await RacaoService.listar(req.farmId, {
      ...req.query,
      incluirInativas: req.query.incluirInativas === "true",
    });
    res.status(200).json({ success: true, data: racoes });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const buscarRacaoController = async (req, res) => {
  try {
    const racao = await RacaoService.buscarPorId(req.farmId, req.params.id);
    res.status(200).json({ success: true, data: racao });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const atualizarRacaoController = async (req, res) => {
  try {
    const racao = await RacaoService.atualizarDados(
      req.farmId,
      req.params.id,
      req.body,
    );
    res.status(200).json({ success: true, data: racao });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const desativarRacaoController = async (req, res) => {
  try {
    const racao = await RacaoService.desativar(
      req.farmId,
      req.user._id,
      req.params.id,
    );
    res.status(200).json({ success: true, data: racao });
  } catch (error) {
    tratarErro(res, error);
  }
};
