import mongoose from "mongoose";

const { Schema } = mongoose;

// ----------------------------------------------------------------------------
// Vocabulário do domínio (exportado para uso em services, validações e front)
// ----------------------------------------------------------------------------
export const FASES_PRODUTIVAS = [
  "creche",
  "crescimento",
  "terminacao",
  "reposicao",
  "gestacao",
  "maternidade",
  "reproducao",
];

export const STATUS_LOTE = ["ativo", "finalizado", "cancelado"];

export const ORIGENS_ANIMAL = [
  "nascimento", // nascidos na granja
  "compra", // animais adquiridos
  "transferencia", // vindos de outro(s) lote(s)
  "outro",
];

// Prefixos para geração automática de código (configurável).
// Os três primeiros seguem os exemplos do briefing (C-001, G-003, T-002).
export const PREFIXO_FASE = {
  creche: "C",
  crescimento: "G",
  terminacao: "T",
  reposicao: "RP",
  gestacao: "GE",
  maternidade: "MA",
  reproducao: "RE",
};

const inteiroNaoNegativo = {
  validator: (v) => Number.isInteger(v) && v >= 0,
  message: "Deve ser um número inteiro maior ou igual a zero",
};

// ----------------------------------------------------------------------------
// Schema
// ----------------------------------------------------------------------------
const loteSchema = new Schema(
  {
    // Tenant: todo lote pertence a uma granja. Base do isolamento.
    farm: {
      type: Schema.Types.ObjectId,
      ref: "Farm",
      required: true,
      index: true,
    },

    // Identificação única DENTRO da granja (ver índice composto abaixo)
    codigo: {
      type: String,
      required: [true, "O código do lote é obrigatório"],
      trim: true,
      uppercase: true,
    },
    nome: {
      type: String,
      required: [true, "O nome do lote é obrigatório"],
      trim: true,
    },
    descricao: { type: String, trim: true, default: "" },

    fase: {
      type: String,
      enum: FASES_PRODUTIVAS,
      required: [true, "A fase produtiva é obrigatória"],
      index: true,
    },
    status: {
      type: String,
      enum: STATUS_LOTE,
      default: "ativo",
      index: true,
    },

    // Quantidade INICIAL é um marco imutável (base para mortalidade, etc.).
    // Quantidade ATUAL só muda via movimentações (ledger), nunca à mão.
    quantidadeInicial: {
      type: Number,
      required: true,
      validate: inteiroNaoNegativo,
    },
    quantidadeAtual: {
      type: Number,
      required: true,
      validate: inteiroNaoNegativo,
    },

    // Pesos em kg. pesoMedioAtual será dirigido pelo módulo de Pesagens.
    pesoMedioInicial: { type: Number, min: 0, default: 0 },
    pesoMedioAtual: { type: Number, min: 0, default: 0 },

    origem: {
      type: String,
      enum: ORIGENS_ANIMAL,
      required: [true, "A origem dos animais é obrigatória"],
    },

    // Rastreabilidade / linhagem. Array já prepara unificação de lotes.
    lotesOrigem: [{ type: Schema.Types.ObjectId, ref: "Lote" }],

    dataEntrada: { type: Date, required: true, default: Date.now },
    dataSaida: { type: Date, default: null }, // preenchida ao finalizar/cancelar

    observacoes: { type: String, trim: true, default: "" },

    // Preenchido quando o lote nasce de um desmame (leitões da maternidade)
    desmame: {
      type: new mongoose.Schema(
        {
          data: Date,
          idadeMediaDias: Number,
          nascidosVivos: Number,
          desmamados: Number,
          mortalidadeMaternidadePct: Number,
          partos: [{ type: mongoose.Schema.Types.ObjectId, ref: "Parto" }],
        },
        { _id: false },
      ),
      default: null,
    },
    motivoCancelamento: { type: String, default: null },

    // Auditoria — o histórico nunca se perde
    criadoPor: { type: Schema.Types.ObjectId, ref: "User" },
    finalizadoPor: { type: Schema.Types.ObjectId, ref: "User" },
    canceladoPor: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

// Código único POR GRANJA (duas granjas podem ter "C-001")
loteSchema.index({ farm: 1, codigo: 1 }, { unique: true });
// Índice para as listagens filtradas mais comuns
loteSchema.index({ farm: 1, status: 1, fase: 1, createdAt: -1 });

// ----------------------------------------------------------------------------
// Regras e guardas de domínio
// ----------------------------------------------------------------------------
loteSchema.methods.podeReceberMovimentacao = function () {
  return this.status === "ativo";
};

// ----------------------------------------------------------------------------
// Base para os indicadores zootécnicos (o que dá para derivar só com o lote).
// Os demais (conversão alimentar, custo/kg, etc.) virão dos módulos próprios.
// ----------------------------------------------------------------------------
loteSchema.methods.diasDePermanencia = function () {
  const fim = this.dataSaida || new Date();
  const ms = fim.getTime() - this.dataEntrada.getTime();
  return Math.max(0, Math.ceil(ms / 86_400_000));
};

loteSchema.methods.ganhoMedioDiarioKg = function () {
  const dias = this.diasDePermanencia();
  if (!dias || this.pesoMedioInicial == null || this.pesoMedioAtual == null) {
    return null;
  }
  const ganho = this.pesoMedioAtual - this.pesoMedioInicial;
  return Number((ganho / dias).toFixed(3));
};

loteSchema.methods.indicadoresBasicos = function () {
  return {
    diasDePermanencia: this.diasDePermanencia(),
    ganhoMedioDiarioKg: this.ganhoMedioDiarioKg(),
    quantidadeInicial: this.quantidadeInicial,
    quantidadeAtual: this.quantidadeAtual,
    pesoMedioInicial: this.pesoMedioInicial,
    pesoMedioAtual: this.pesoMedioAtual,
    // mortalidade, conversão alimentar, custo/animal, custo/kg, receita e
    // rentabilidade dependem de Mortalidade, Alimentação, Custos e Financeiro.
  };
};

export default mongoose.model("Lote", loteSchema);
