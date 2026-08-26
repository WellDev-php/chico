import mongoose from "mongoose";

const { Schema } = mongoose;

// ----------------------------------------------------------------------------
// Vocabulário do domínio (específico de pesagem — distinto de fase de Lote)
// ----------------------------------------------------------------------------
export const TIPOS_PESAGEM = ["lote", "individual"];

export const FASES_PESAGEM = [
  "entrada_creche",
  "saida_creche",
  "crescimento",
  "terminacao",
  "pre_abate",
  "matrizes",
  "reprodutores",
  "gestacao",
  "lactacao",
];

// ativa: vale para cálculos | cancelada: anulada (mantida) | corrigida: substituída
export const STATUS_PESAGEM = ["ativa", "cancelada", "corrigida"];

const pesagemSchema = new Schema(
  {
    // Tenant
    farm: {
      type: Schema.Types.ObjectId,
      ref: "Farm",
      required: true,
      index: true,
    },

    data: { type: Date, required: true, default: Date.now },
    tipo: { type: String, enum: TIPOS_PESAGEM, required: true },
    fase: { type: String, enum: FASES_PESAGEM, required: true },

    // Contexto produtivo. Uma pesagem pertence a um lote OU a um animal (ver
    // validação no service). Em pesagem individual, o lote "atual" também pode
    // ser registrado para contexto.
    lote: {
      type: Schema.Types.ObjectId,
      ref: "Lote",
      default: null,
      index: true,
    },
    // O modelo Animal ainda não existe; guardamos a ref (futuro) e/ou a
    // identificação (brinco/tatuagem) para já suportar pesagem individual.
    animal: {
      type: Schema.Types.ObjectId,
      ref: "Animal",
      default: null,
      index: true,
    },
    animalIdentificacao: { type: String, trim: true, default: null },

    baia: { type: Schema.Types.ObjectId, ref: "Baia", default: null },

    quantidadeAnimaisPesados: {
      type: Number,
      required: true,
      validate: {
        validator: (v) => Number.isInteger(v) && v >= 1,
        message: "A quantidade pesada deve ser um inteiro maior ou igual a 1",
      },
    },
    pesoTotal: { type: Number, required: true, min: 0 }, // kg
    pesoMedio: { type: Number, required: true, min: 0 }, // kg

    // Amostras individuais (opcional). Habilita uniformidade (CV) no futuro.
    amostras: { type: [Number], default: undefined },

    responsavel: { type: Schema.Types.ObjectId, ref: "User" },
    equipamento: { type: String, trim: true, default: null },
    observacoes: { type: String, trim: true, default: "" },

    status: {
      type: String,
      enum: STATUS_PESAGEM,
      default: "ativa",
      index: true,
    },

    // Rastro de correção/cancelamento (histórico preservado)
    corrigePesagem: {
      type: Schema.Types.ObjectId,
      ref: "Pesagem",
      default: null,
    },
    motivoCancelamento: { type: String, default: null },
    canceladaPor: { type: Schema.Types.ObjectId, ref: "User" },
    corrigidaPor: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

// Índices voltados a CONSULTA HISTÓRICA (evolução por lote / por animal / por fase)
pesagemSchema.index({ farm: 1, lote: 1, status: 1, data: 1 });
pesagemSchema.index({ farm: 1, animal: 1, status: 1, data: 1 });
pesagemSchema.index({ farm: 1, fase: 1, data: 1 });
pesagemSchema.index({ farm: 1, tipo: 1, status: 1, data: -1 });

// Coeficiente de variação das amostras → base de "uniformidade do lote" (futuro)
pesagemSchema.methods.uniformidade = function () {
  if (!this.amostras || this.amostras.length < 2) return null;
  const n = this.amostras.length;
  const media = this.amostras.reduce((a, b) => a + b, 0) / n;
  if (media === 0) return null;
  const variancia =
    this.amostras.reduce((acc, x) => acc + (x - media) ** 2, 0) / n;
  const desvio = Math.sqrt(variancia);
  return Number(((desvio / media) * 100).toFixed(2)); // CV em %
};

export default mongoose.model("Pesagem", pesagemSchema);
