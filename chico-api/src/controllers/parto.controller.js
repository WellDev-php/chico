import PartoService from "../services/parto.service.js";

const tratarErro = (res, error) =>
  res
    .status(error.statusCode || 500)
    .json({ success: false, message: error.message });

export const registrarPartoController = async (req, res) => {
  try {
    const parto = await PartoService.registrar(
      req.farmId,
      req.user._id,
      req.body,
    );
    res.status(201).json({ success: true, data: parto });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const listarPartosController = async (req, res) => {
  try {
    const partos = await PartoService.listar(req.farmId, req.query);
    res.status(200).json({ success: true, data: partos });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const historicoMatrizController = async (req, res) => {
  try {
    const resultado = await PartoService.historicoMatriz(
      req.farmId,
      req.params.matrizId,
    );
    res.status(200).json({ success: true, data: resultado });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const buscarPartoController = async (req, res) => {
  try {
    const parto = await PartoService.buscarPorId(req.farmId, req.params.id);
    res.status(200).json({
      success: true,
      data: { ...parto.toObject(), indicadores: parto.indicadores() },
    });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const cancelarPartoController = async (req, res) => {
  try {
    const parto = await PartoService.cancelar(
      req.farmId,
      req.user._id,
      req.params.id,
      { motivo: req.body?.motivo },
    );
    res.status(200).json({ success: true, data: parto });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const corrigirPartoController = async (req, res) => {
  try {
    const resultado = await PartoService.corrigir(
      req.farmId,
      req.user._id,
      req.params.id,
      req.body,
    );
    res.status(201).json({ success: true, data: resultado });
  } catch (error) {
    tratarErro(res, error);
  }
};
