import mongoose from "mongoose";

const { Schema } = mongoose;

export const TIPOS_PARTO = ["normal", "assistido", "cesariana"];
export const STATUS_PARTO = ["ativa", "cancelada", "corrigida"];

// Resultado consolidado da leitegada. O próprio Parto É a leitegada — um futuro
// modelo Leitao referenciará este documento para o cadastro individual.
const leitegadaSchema = new Schema(
  {
    nascidosVivos: { type: Number, default: 0, min: 0 },
    natimortos: { type: Number, default: 0, min: 0 },
    mumificados: { type: Number, default: 0, min: 0 },
    inviaveis: { type: Number, default: 0, min: 0 },
    // Informativo; por padrão NÃO entra na soma do total (ver service)
    mortosDuranteParto: { type: Number, default: 0, min: 0 },

    totalNascidos: { type: Number, default: 0, min: 0 }, // calculado

    pesoTotal: { type: Number, default: null, min: 0 }, // kg
    pesoMedioNascimento: { type: Number, default: null, min: 0 }, // kg
  },
  { _id: false },
);

const partoSchema = new Schema(
  {
    // Tenant
    farm: {
      type: Schema.Types.ObjectId,
      ref: "Farm",
      required: true,
      index: true,
    },

    // Vínculos reprodutivos. Os modelos ainda não existem: guardamos a ref
    // (futuro) e/ou a identificação textual (brinco/registro) para já operar.
    matriz: { type: Schema.Types.ObjectId, ref: "Matriz", default: null, index: true },
    matrizIdentificacao: { type: String, trim: true, default: null },
    reprodutor: { type: Schema.Types.ObjectId, ref: "Reprodutor", default: null },
    reprodutorIdentificacao: { type: String, trim: true, default: null },
    // Gestação encerrada por este parto (fechamento feito pelo módulo de Gestação)
    gestacao: { type: Schema.Types.ObjectId, ref: "Gestacao", default: null },

    baia: { type: Schema.Types.ObjectId, ref: "Baia", default: null },
    // Lote de origem da leitegada (opcional, para evolução futura dos leitões)
    lote: { type: Schema.Types.ObjectId, ref: "Lote", default: null },

    inicio: { type: Date, required: true },
    termino: { type: Date, default: null },
    duracaoMinutos: { type: Number, default: null, min: 0 },

    tipoParto: { type: String, enum: TIPOS_PARTO, default: "normal" },

    leitegada: { type: leitegadaSchema, default: () => ({}) },

    observacoes: { type: String, trim: true, default: "" },

    // Desmame da leitegada: os leitões passam para um lote de creche
    desmame: {
      type: new Schema({ data: Date, lote: { type: Schema.Types.ObjectId, ref: "Lote" } }, { _id: false }),
      default: null,
    },
    responsavel: { type: Schema.Types.ObjectId, ref: "User" },

    status: { type: String, enum: STATUS_PARTO, default: "ativa", index: true },

    // Rastro de correção/cancelamento (histórico preservado)
    corrigeParto: { type: Schema.Types.ObjectId, ref: "Parto", default: null },
    motivoCancelamento: { type: String, default: null },
    canceladaPor: { type: Schema.Types.ObjectId, ref: "User" },
    corrigidaPor: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

// Histórico reprodutivo por matriz (visão cronológica) e partos por período
partoSchema.index({ farm: 1, matriz: 1, status: 1, inicio: 1 });
partoSchema.index({ farm: 1, inicio: -1 });

// Indicadores deriváveis do próprio parto
partoSchema.methods.indicadores = function () {
  const l = this.leitegada;
  const total = l.totalNascidos;
  const perdasAoNascer = l.natimortos + l.mumificados;
  return {
    totalNascidos: total,
    nascidosVivos: l.nascidosVivos,
    mortalidadeAoNascimento:
      total > 0 ? Number((perdasAoNascer / total).toFixed(4)) : null,
    taxaNascidosVivos:
      total > 0 ? Number((l.nascidosVivos / total).toFixed(4)) : null,
    duracaoMinutos: this.duracaoMinutos,
    // prolificidade, intervalo entre partos e desempenho ao longo da vida
    // dependem do conjunto de partos da matriz (ver histórico no service).
  };
};

export default mongoose.model("Parto", partoSchema);