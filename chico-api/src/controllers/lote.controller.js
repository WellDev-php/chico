import LoteService from "../services/lote.service.js";

export const criarLoteController = async (req, res) => {
  try {
    const lote = await LoteService.criar(req.farmId, req.user._id, req.body);
    res.status(201).json({ success: true, data: lote });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const listarLotesController = async (req, res) => {
  try {
    const { status, fase, q } = req.query;
    const lotes = await LoteService.listar(req.farmId, { status, fase, q });
    res.status(200).json({ success: true, data: lotes });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const buscarLoteController = async (req, res) => {
  try {
    const lote = await LoteService.buscarPorId(req.farmId, req.params.id);
    // Já devolve os indicadores deriváveis do próprio lote
    res.status(200).json({
      success: true,
      data: { ...lote.toObject(), indicadores: lote.indicadoresBasicos() },
    });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const listarMovimentacoesController = async (req, res) => {
  try {
    const movimentacoes = await LoteService.buscarMovimentacoes(
      req.farmId,
      req.params.id,
    );
    res.status(200).json({ success: true, data: movimentacoes });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const buscarLinhagemController = async (req, res) => {
  try {
    const linhagem = await LoteService.buscarLinhagem(
      req.farmId,
      req.params.id,
    );
    res.status(200).json({ success: true, data: linhagem });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const atualizarLoteController = async (req, res) => {
  try {
    const lote = await LoteService.atualizarDados(
      req.farmId,
      req.params.id,
      req.body,
    );
    res.status(200).json({ success: true, data: lote });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const finalizarLoteController = async (req, res) => {
  try {
    const lote = await LoteService.finalizar(
      req.farmId,
      req.user._id,
      req.params.id,
      { dataSaida: req.body?.dataSaida },
    );
    res.status(200).json({ success: true, data: lote });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const cancelarLoteController = async (req, res) => {
  try {
    const lote = await LoteService.cancelar(
      req.farmId,
      req.user._id,
      req.params.id,
      { motivo: req.body?.motivo },
    );
    res.status(200).json({ success: true, data: lote });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const registrarMorteController = async (req, res) => {
  try {
    const { quantidade, causa, motivo, referencia } = req.body;
    const lote = await LoteService.registrarMorte(
      req.farmId,
      req.user._id,
      req.params.id,
      { quantidade, causa, motivo, referencia },
    );
    res.status(200).json({ success: true, data: lote });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const registrarVendaController = async (req, res) => {
  try {
    const { quantidade, motivo, pesoMedioMomento, referencia } = req.body;
    const lote = await LoteService.registrarVenda(
      req.farmId,
      req.user._id,
      req.params.id,
      { quantidade, motivo, pesoMedioMomento, referencia },
    );
    res.status(200).json({ success: true, data: lote });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const registrarAbateController = async (req, res) => {
  try {
    const { quantidade, motivo, pesoMedioMomento, referencia } = req.body;
    const lote = await LoteService.registrarAbate(
      req.farmId,
      req.user._id,
      req.params.id,
      { quantidade, motivo, pesoMedioMomento, referencia },
    );
    res.status(200).json({ success: true, data: lote });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const registrarEntradaController = async (req, res) => {
  try {
    const { quantidade, motivo, pesoMedioMomento, referencia } = req.body;
    const lote = await LoteService.registrarEntrada(
      req.farmId,
      req.user._id,
      req.params.id,
      { quantidade, motivo, pesoMedioMomento, referencia },
    );
    res.status(200).json({ success: true, data: lote });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const registrarAjusteController = async (req, res) => {
  try {
    const { quantidade, motivo } = req.body;
    const lote = await LoteService.registrarAjuste(
      req.farmId,
      req.user._id,
      req.params.id,
      { quantidade, motivo },
    );
    res.status(200).json({ success: true, data: lote });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const registrarTransferenciaController = async (req, res) => {
  try {
    const { loteDestinoId, quantidade, motivo } = req.body;
    const resultado = await LoteService.transferir(
      req.farmId,
      req.user._id,
      req.params.id,
      { loteDestinoId, quantidade, motivo },
    );
    res.status(200).json({ success: true, data: resultado });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const indicadoresLoteController = async (req, res) => {
  try {
    const data = await LoteService.indicadores(req.farmId, req.params.id);
    res.status(200).json({ success: true, data });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.statusCode ? error.message : "Erro interno do servidor" });
  }
};

export const mortalidadeGranjaController = async (req, res) => {
  try {
    const data = await LoteService.mortalidadeGranja(req.farmId, { dias: req.query.dias });
    res.status(200).json({ success: true, data });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.statusCode ? error.message : "Erro interno do servidor" });
  }
};
