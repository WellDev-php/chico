import BaiaService from "../services/baia.service.js";

const tratarErro = (res, error) =>
  res
    .status(error.statusCode || 500)
    .json({ success: false, message: error.message });

export const criarBaiaController = async (req, res) => {
  try {
    const baia = await BaiaService.criar(req.farmId, req.user._id, req.body);
    res.status(201).json({ success: true, data: baia });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const listarBaiasController = async (req, res) => {
  try {
    const { status, finalidade, setor, q, incluirInativas } = req.query;
    const baias = await BaiaService.listar(req.farmId, {
      status,
      finalidade,
      setor,
      q,
      incluirInativas: incluirInativas === "true",
    });
    res.status(200).json({ success: true, data: baias });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const buscarBaiaController = async (req, res) => {
  try {
    const baia = await BaiaService.buscarPorId(req.farmId, req.params.id);
    res.status(200).json({
      success: true,
      data: { ...baia.toObject(), indicadores: baia.indicadoresBasicos() },
    });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const listarOcupacoesController = async (req, res) => {
  try {
    const ocupacoes = await BaiaService.listarOcupacoes(
      req.farmId,
      req.params.id,
    );
    res.status(200).json({ success: true, data: ocupacoes });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const atualizarBaiaController = async (req, res) => {
  try {
    const baia = await BaiaService.atualizarDados(
      req.farmId,
      req.params.id,
      req.body,
    );
    res.status(200).json({ success: true, data: baia });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const limpezaBaiaController = async (req, res) => {
  try {
    const baia = await BaiaService.enviarParaLimpeza(
      req.farmId,
      req.user._id,
      req.params.id,
      { motivo: req.body?.motivo },
    );
    res.status(200).json({ success: true, data: baia });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const manutencaoBaiaController = async (req, res) => {
  try {
    const baia = await BaiaService.enviarParaManutencao(
      req.farmId,
      req.user._id,
      req.params.id,
      { motivo: req.body?.motivo },
    );
    res.status(200).json({ success: true, data: baia });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const interditarBaiaController = async (req, res) => {
  try {
    const baia = await BaiaService.interditar(
      req.farmId,
      req.user._id,
      req.params.id,
      { motivo: req.body?.motivo },
    );
    res.status(200).json({ success: true, data: baia });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const liberarBaiaController = async (req, res) => {
  try {
    const baia = await BaiaService.liberar(
      req.farmId,
      req.user._id,
      req.params.id,
    );
    res.status(200).json({ success: true, data: baia });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const desativarBaiaController = async (req, res) => {
  try {
    const baia = await BaiaService.desativar(
      req.farmId,
      req.user._id,
      req.params.id,
      { motivo: req.body?.motivo },
    );
    res.status(200).json({ success: true, data: baia });
  } catch (error) {
    tratarErro(res, error);
  }
};

export const alojarLoteController = async (req, res) => {
  try {
    const resultado = await BaiaService.alojarLote(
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

export const encerrarOcupacaoController = async (req, res) => {
  try {
    const resultado = await BaiaService.encerrarOcupacao(
      req.farmId,
      req.user._id,
      req.params.id,
      req.params.ocupacaoId,
      req.body,
    );
    res.status(200).json({ success: true, data: resultado });
  } catch (error) {
    tratarErro(res, error);
  }
};
