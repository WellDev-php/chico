import FornecimentoService from "../services/fornecimento.service.js";

const tratarErro = (res, error) =>
  res
    .status(error.statusCode || 500)
    .json({ success: false, message: error.message });

export const registrarFornecimentoController = async (req, res) => {
  try {
    const forn = await FornecimentoService.registrar(
      req.farmId,
      req.user._id,
      req.body,
    );
    res.status(201).json({ success: true, data: forn });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const listarFornecimentosController = async (req, res) => {
  try {
    const fornecimentos = await FornecimentoService.listar(
      req.farmId,
      req.query,
    );
    res.status(200).json({ success: true, data: fornecimentos });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const buscarFornecimentoController = async (req, res) => {
  try {
    const forn = await FornecimentoService.buscarPorId(
      req.farmId,
      req.params.id,
    );
    res.status(200).json({ success: true, data: forn });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const consumoLoteController = async (req, res) => {
  try {
    const resumo = await FornecimentoService.consumoLote(
      req.farmId,
      req.params.loteId,
      req.query,
    );
    res.status(200).json({ success: true, data: resumo });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const consumoBaiaController = async (req, res) => {
  try {
    const resumo = await FornecimentoService.consumoBaia(
      req.farmId,
      req.params.baiaId,
      req.query,
    );
    res.status(200).json({ success: true, data: resumo });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const consumoAnimalController = async (req, res) => {
  try {
    const resumo = await FornecimentoService.consumoAnimal(
      req.farmId,
      req.params.animalId,
      req.query,
    );
    res.status(200).json({ success: true, data: resumo });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const cancelarFornecimentoController = async (req, res) => {
  try {
    const forn = await FornecimentoService.cancelar(
      req.farmId,
      req.user._id,
      req.params.id,
      { motivo: req.body?.motivo },
    );
    res.status(200).json({ success: true, data: forn });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const corrigirFornecimentoController = async (req, res) => {
  try {
    const resultado = await FornecimentoService.corrigir(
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
