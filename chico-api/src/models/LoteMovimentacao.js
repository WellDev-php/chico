import mongoose from "mongoose";

const { Schema } = mongoose;

// Tipos de movimentação. O enum já contempla as operações FUTURAS descritas
// no briefing, para que os módulos seguintes só precisem *anexar* registros
// aqui, sem alterar o schema.
export const TIPOS_MOVIMENTACAO = [
  "entrada_inicial", // criação do lote (genesis)
  "entrada", // entrada de animais
  "saida", // saída genérica
  "morte", // mortalidade
  "venda", // venda
  "abate", // abate
  "transferencia_entrada", // recebido de outro lote
  "transferencia_saida", // enviado para outro lote
  "ajuste", // acerto manual auditado
];

// Causas de morte mais comuns na suinocultura. Lista fechada para virar
// indicador (mortalidade por causa); detalhes vão em "motivo".
export const CAUSAS_MORTE = [
  "respiratoria", // pneumonia, pleuropneumonia
  "diarreia", // colibacilose, enterites
  "esmagamento", // maternidade
  "refugo", // baixo peso, inviável
  "morte_subita",
  "prolapso",
  "mordedura", // caudofagia, brigas
  "outra",
];

// Livro-razão append-only. Cada linha registra uma mudança de efetivo e a
// quantidade RESULTANTE no momento — permite reconstruir o histórico e auditar.
const movimentacaoSchema = new Schema(
  {
    farm: {
      type: Schema.Types.ObjectId,
      ref: "Farm",
      required: true,
      index: true,
    },
    lote: {
      type: Schema.Types.ObjectId,
      ref: "Lote",
      required: true,
      index: true,
    },

    tipo: { type: String, enum: TIPOS_MOVIMENTACAO, required: true },

    // Delta com sinal: positivo entra, negativo sai.
    quantidade: { type: Number, required: true },
    // Snapshot do efetivo do lote logo após aplicar este delta.
    quantidadeResultante: { type: Number, required: true, min: 0 },

    pesoMedioMomento: { type: Number, min: 0, default: null },
    motivo: { type: String, trim: true, default: "" },
    // Só em lançamentos do tipo "morte"
    causaMorte: { type: String, enum: [...CAUSAS_MORTE, null], default: null },

    // Ponte genérica para o registro de origem em outros módulos
    // (ex.: { tipo: "venda", id: <ObjectId da venda> }). Preenchido no futuro.
    referencia: {
      tipo: { type: String, default: null },
      id: { type: Schema.Types.ObjectId, default: null },
    },

    data: { type: Date, required: true, default: Date.now },
    registradoPor: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

// Consulta típica: histórico de um lote em ordem cronológica
movimentacaoSchema.index({ farm: 1, lote: 1, data: 1 });
// Indicador de mortalidade da granja por período
movimentacaoSchema.index({ farm: 1, tipo: 1, data: 1 });

export default mongoose.model("LoteMovimentacao", movimentacaoSchema);