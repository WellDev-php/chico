import mongoose from "mongoose";

const { Schema } = mongoose;

// ----------------------------------------------------------------------------
// Vocabulário do domínio
// ----------------------------------------------------------------------------
// Finalidades da baia. Observe que é um conjunto DIFERENTE das fases de Lote:
// inclui quarentena e enfermaria (ambientes que não são fase produtiva de lote).
export const FINALIDADES_BAIA = [
  "maternidade",
  "creche",
  "crescimento",
  "terminacao",
  "gestacao",
  "reproducao",
  "quarentena",
  "enfermaria",
  "reposicao",
];

export const STATUS_BAIA = [
  "disponivel",
  "ocupada",
  "em_limpeza",
  "em_manutencao",
  "interditada",
];

// Subdocumento de estrutura física. Os três primeiros são preenchidos hoje;
// os demais já estão declarados para entrar sem refatoração (sensores, etc.).
const estruturaSchema = new Schema(
  {
    tipoPiso: { type: String, default: null },
    tipoBebedouro: { type: String, default: null },
    tipoComedouro: { type: String, default: null },
    ventilacao: { type: String, default: null },
    aquecimento: { type: String, default: null },
    escamoteador: { type: Boolean, default: null },
    disponibilidadeAgua: { type: String, default: null },
    temperaturaAmbiente: { type: Number, default: null }, // futuro: IoT
  },
  { _id: false },
);

const inteiroNaoNegativo = {
  validator: (v) => Number.isInteger(v) && v >= 0,
  message: "Deve ser um número inteiro maior ou igual a zero",
};

// ----------------------------------------------------------------------------
// Schema
// ----------------------------------------------------------------------------
const baiaSchema = new Schema(
  {
    // Tenant
    farm: {
      type: Schema.Types.ObjectId,
      ref: "Farm",
      required: true,
      index: true,
    },

    codigo: {
      type: String,
      required: [true, "O código da baia é obrigatório"],
      trim: true,
      uppercase: true,
    },
    nome: {
      type: String,
      required: [true, "O nome/identificação da baia é obrigatório"],
      trim: true,
    },
    descricao: { type: String, trim: true, default: "" },

    // Localização. String por enquanto; pode virar ref a um modelo Setor/Galpão.
    setor: { type: String, trim: true, default: "" },

    finalidade: {
      type: String,
      enum: FINALIDADES_BAIA,
      required: [true, "A finalidade da baia é obrigatória"],
      index: true,
    },

    capacidadeMaxima: {
      type: Number,
      required: [true, "A capacidade máxima é obrigatória"],
      validate: {
        validator: (v) => Number.isInteger(v) && v > 0,
        message: "A capacidade máxima deve ser um inteiro maior que zero",
      },
    },
    // Efetivo atual. Só muda por alojamento/saída (atômico), nunca à mão.
    quantidadeAtual: {
      type: Number,
      default: 0,
      validate: inteiroNaoNegativo,
    },

    areaM2: { type: Number, min: 0, default: null },

    estrutura: { type: estruturaSchema, default: () => ({}) },

    status: {
      type: String,
      enum: STATUS_BAIA,
      default: "disponivel",
      index: true,
    },
    // Motivo associado ao status atual (interdição, manutenção, etc.)
    motivoStatus: { type: String, default: null },

    observacoes: { type: String, trim: true, default: "" },

    // Soft delete (desativação) — separado do status operacional.
    ativa: { type: Boolean, default: true, index: true },
    desativadaEm: { type: Date, default: null },
    desativadaPor: { type: Schema.Types.ObjectId, ref: "User" },

    criadoPor: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

// Código único POR GRANJA
baiaSchema.index({ farm: 1, codigo: 1 }, { unique: true });
// Listagens filtradas comuns
baiaSchema.index({ farm: 1, ativa: 1, status: 1, finalidade: 1 });

// Defesa em profundidade para saves diretos (o $inc atômico já protege o resto)
baiaSchema.pre("validate", function (next) {
  if (this.quantidadeAtual > this.capacidadeMaxima) {
    return next(
      new Error(
        "A quantidade de animais não pode exceder a capacidade da baia",
      ),
    );
  }
  next();
});

// ----------------------------------------------------------------------------
// Regras e indicadores
// ----------------------------------------------------------------------------
baiaSchema.methods.podeReceberAnimais = function () {
  return this.ativa && ["disponivel", "ocupada"].includes(this.status);
};

baiaSchema.methods.vagasDisponiveis = function () {
  return this.capacidadeMaxima - this.quantidadeAtual;
};

baiaSchema.methods.taxaOcupacao = function () {
  if (!this.capacidadeMaxima) return 0;
  return Number((this.quantidadeAtual / this.capacidadeMaxima).toFixed(4));
};

baiaSchema.methods.indicadoresBasicos = function () {
  return {
    capacidadeMaxima: this.capacidadeMaxima,
    quantidadeAtual: this.quantidadeAtual,
    vagasDisponiveis: this.vagasDisponiveis(),
    taxaOcupacao: this.taxaOcupacao(), // 0..1
    // tempo médio de ocupação, tempo em limpeza/manutenção, nº de lotes,
    // mortalidade/baia, ganho/baia e conversão/baia derivam do histórico de
    // ocupações somado aos módulos de Mortalidade, Pesagens e Alimentação.
  };
};

export default mongoose.model("Baia", baiaSchema);
