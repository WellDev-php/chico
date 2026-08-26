import PesagemService from "../services/pesagem.service.js";

const tratarErro = (res, error) =>
  res
    .status(error.statusCode || 500)
    .json({ success: false, message: error.message });

export const registrarPesagemController = async (req, res) => {
  try {
    const pesagem = await PesagemService.registrar(
      req.farmId,
      req.user._id,
      req.body,
    );
    res.status(201).json({ success: true, data: pesagem });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const listarPesagensController = async (req, res) => {
  try {
    const pesagens = await PesagemService.listar(req.farmId, req.query);
    res.status(200).json({ success: true, data: pesagens });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const buscarPesagemController = async (req, res) => {
  try {
    const pesagem = await PesagemService.buscarPorId(req.farmId, req.params.id);
    const data = pesagem.toObject();
    data.uniformidade = pesagem.uniformidade();
    res.status(200).json({ success: true, data });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const historicoLoteController = async (req, res) => {
  try {
    const resultado = await PesagemService.historicoLote(
      req.farmId,
      req.params.loteId,
    );
    res.status(200).json({ success: true, data: resultado });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const historicoAnimalController = async (req, res) => {
  try {
    const resultado = await PesagemService.historicoAnimal(
      req.farmId,
      req.params.animalId,
    );
    res.status(200).json({ success: true, data: resultado });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const cancelarPesagemController = async (req, res) => {
  try {
    const pesagem = await PesagemService.cancelar(
      req.farmId,
      req.user._id,
      req.params.id,
      { motivo: req.body?.motivo },
    );
    res.status(200).json({ success: true, data: pesagem });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const corrigirPesagemController = async (req, res) => {
  try {
    const resultado = await PesagemService.corrigir(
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
