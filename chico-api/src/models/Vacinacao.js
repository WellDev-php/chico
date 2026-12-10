import mongoose from "mongoose";

const { Schema } = mongoose;

// ----------------------------------------------------------------------------
// Vocabulário do domínio
// ----------------------------------------------------------------------------
export const ALVOS_VACINACAO = ["lote", "individual"];

export const TIPOS_VACINACAO = [
  "preventiva",
  "obrigatoria",
  "reforco",
  "emergencial",
  "entrada",
  "pre_parto",
  "pre_desmame",
  "protocolo",
];

export const VIAS_APLICACAO = [
  "intramuscular",
  "subcutanea",
  "oral",
  "intranasal",
  "outra",
];

export const UNIDADES_DOSE = ["ml", "dose", "mg", "ui"];

export const SITUACOES_REFORCO = ["pendente", "realizado", "nao_aplicavel"];

export const STATUS_VACINACAO = ["ativa", "cancelada", "corrigida"];

// Dados do produto/partida aplicado — base para rastreabilidade e estoque futuro
const vacinaSchema = new Schema(
  {
    nome: { type: String, required: true, trim: true },
    fabricante: { type: String, trim: true, default: null },
    loteVacina: { type: String, trim: true, default: null }, // lote de fabricação
    partida: { type: String, trim: true, default: null },
    validade: { type: Date, default: null },
  },
  { _id: false },
);

// Controle de reforço — alimenta alertas e o calendário sanitário
const reforcoSchema = new Schema(
  {
    necessario: { type: Boolean, default: false },
    intervaloDias: { type: Number, default: null },
    dataPrevista: { type: Date, default: null },
    situacao: {
      type: String,
      enum: SITUACOES_REFORCO,
      default: "nao_aplicavel",
    },
    // Aplicação que cumpriu este reforço (preenchida em aplicarReforco)
    aplicacaoReforco: {
      type: Schema.Types.ObjectId,
      ref: "Vacinacao",
      default: null,
    },
  },
  { _id: false },
);

const vacinacaoSchema = new Schema(
  {
    // Tenant
    farm: {
      type: Schema.Types.ObjectId,
      ref: "Farm",
      required: true,
      index: true,
    },

    data: { type: Date, required: true, default: Date.now },
    alvo: { type: String, enum: ALVOS_VACINACAO, required: true },
    tipo: { type: String, enum: TIPOS_VACINACAO, required: true },

    // Contexto produtivo — lote OU animal (validado no service)
    lote: { type: Schema.Types.ObjectId, ref: "Lote", default: null, index: true },
    animal: { type: Schema.Types.ObjectId, ref: "Animal", default: null, index: true },
    animalIdentificacao: { type: String, trim: true, default: null },
    baia: { type: Schema.Types.ObjectId, ref: "Baia", default: null },

    // Snapshot no momento da aplicação → cobertura por fase/lote sem input extra
    faseProdutiva: { type: String, default: null },
    quantidadeAnimais: { type: Number, default: 1, min: 1 },

    vacina: { type: vacinaSchema, required: true },
    // Ponte para o futuro módulo de Estoque de Vacinas
    estoqueLoteId: { type: Schema.Types.ObjectId, ref: "EstoqueVacina", default: null },

    viaAplicacao: { type: String, enum: VIAS_APLICACAO, required: true },
    localAplicacao: { type: String, trim: true, default: null },

    dose: { type: Number, default: null, min: 0 },
    unidadeDose: { type: String, enum: UNIDADES_DOSE, default: null },
    doseTotal: { type: Number, default: null, min: 0 }, // consumo = dose × animais

    motivo: { type: String, trim: true, default: "" },
    observacoes: { type: String, trim: true, default: "" },
    responsavel: { type: Schema.Types.ObjectId, ref: "User" },

    reforco: { type: reforcoSchema, default: () => ({}) },

    // Carência: dias após a aplicação em que o animal não pode ir para venda
    // ou abate (resíduo do produto na carne).
    carenciaDias: { type: Number, min: 0, default: null },
    liberadoParaAbateEm: { type: Date, default: null, index: true },

    // Seam para protocolos sanitários (módulo futuro)
    protocoloId: { type: Schema.Types.ObjectId, ref: "ProtocoloSanitario", default: null },
    protocoloEtapa: { type: String, default: null },

    status: { type: String, enum: STATUS_VACINACAO, default: "ativa", index: true },

    // Rastro de correção/cancelamento (histórico preservado)
    corrigeVacinacao: { type: Schema.Types.ObjectId, ref: "Vacinacao", default: null },
    motivoCancelamento: { type: String, default: null },
    canceladaPor: { type: Schema.Types.ObjectId, ref: "User" },
    corrigidaPor: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

// Índices voltados a histórico sanitário, cobertura e alertas de reforço
vacinacaoSchema.index({ farm: 1, lote: 1, status: 1, data: 1 });
vacinacaoSchema.index({ farm: 1, animal: 1, status: 1, data: 1 });
vacinacaoSchema.index({ farm: 1, status: 1, "reforco.situacao": 1, "reforco.dataPrevista": 1 });
vacinacaoSchema.index({ farm: 1, "vacina.nome": 1, data: -1 });

export default mongoose.model("Vacinacao", vacinacaoSchema);