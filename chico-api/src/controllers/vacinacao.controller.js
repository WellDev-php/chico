import VacinacaoService from "../services/vacinacao.service.js";

const tratarErro = (res, error) =>
  res
    .status(error.statusCode || 500)
    .json({ success: false, message: error.message });

export const registrarVacinacaoController = async (req, res) => {
  try {
    const vac = await VacinacaoService.registrar(
      req.farmId,
      req.user._id,
      req.body,
    );
    res.status(201).json({ success: true, data: vac });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const listarVacinacoesController = async (req, res) => {
  try {
    const vacinacoes = await VacinacaoService.listar(req.farmId, req.query);
    res.status(200).json({ success: true, data: vacinacoes });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const reforcosPendentesController = async (req, res) => {
  try {
    const pendentes = await VacinacaoService.reforcosPendentes(req.farmId, {
      ate: req.query?.ate,
    });
    res.status(200).json({ success: true, data: pendentes });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const historicoLoteVacinacaoController = async (req, res) => {
  try {
    const historico = await VacinacaoService.historicoLote(
      req.farmId,
      req.params.loteId,
    );
    res.status(200).json({ success: true, data: historico });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const historicoAnimalVacinacaoController = async (req, res) => {
  try {
    const historico = await VacinacaoService.historicoAnimal(
      req.farmId,
      req.params.animalId,
    );
    res.status(200).json({ success: true, data: historico });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const buscarVacinacaoController = async (req, res) => {
  try {
    const vac = await VacinacaoService.buscarPorId(req.farmId, req.params.id);
    res.status(200).json({ success: true, data: vac });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const cancelarVacinacaoController = async (req, res) => {
  try {
    const vac = await VacinacaoService.cancelar(
      req.farmId,
      req.user._id,
      req.params.id,
      { motivo: req.body?.motivo },
    );
    res.status(200).json({ success: true, data: vac });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const corrigirVacinacaoController = async (req, res) => {
  try {
    const resultado = await VacinacaoService.corrigir(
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

export const aplicarReforcoController = async (req, res) => {
  try {
    const resultado = await VacinacaoService.aplicarReforco(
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
