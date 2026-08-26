import mongoose from "mongoose";

const { Schema } = mongoose;

export const STATUS_OCUPACAO = ["ativa", "encerrada"];

// Cada documento é UMA estadia de um lote numa baia, com seu próprio histórico.
// É o que permite responder "quais animais ocuparam esta baia em tal período"
// sem acoplar a baia a um único lote.
const ocupacaoSchema = new Schema(
  {
    farm: {
      type: Schema.Types.ObjectId,
      ref: "Farm",
      required: true,
      index: true,
    },
    baia: {
      type: Schema.Types.ObjectId,
      ref: "Baia",
      required: true,
      index: true,
    },
    lote: {
      type: Schema.Types.ObjectId,
      ref: "Lote",
      required: true,
      index: true,
    },

    status: { type: String, enum: STATUS_OCUPACAO, default: "ativa" },

    quantidadeInicial: { type: Number, required: true, min: 0 },
    quantidadeFinal: { type: Number, default: null, min: 0 },

    dataEntrada: { type: Date, required: true, default: Date.now },
    dataSaida: { type: Date, default: null },

    motivoSaida: { type: String, default: "" },

    registradoPor: { type: Schema.Types.ObjectId, ref: "User" },
    encerradoPor: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

// Histórico cronológico da baia
ocupacaoSchema.index({ farm: 1, baia: 1, dataEntrada: 1 });
// "Onde está o lote X agora?" → ocupações ativas por lote
ocupacaoSchema.index({ farm: 1, lote: 1, status: 1 });

export default mongoose.model("BaiaOcupacao", ocupacaoSchema);
