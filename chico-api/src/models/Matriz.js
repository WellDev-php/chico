import mongoose from "mongoose";

const { Schema } = mongoose;

// Fêmeas reprodutoras do plantel. "leitoa" vira "matriz" no primeiro parto.
export const CATEGORIAS_MATRIZ = ["leitoa", "matriz"];
export const STATUS_MATRIZ = ["ativa", "descartada", "morta"];

const matrizSchema = new Schema(
  {
    farm: { type: Schema.Types.ObjectId, ref: "Farm", required: true, index: true },
    // Brinco/tatuagem: identificação única dentro da granja
    identificacao: { type: String, required: true, trim: true, uppercase: true },
    categoria: { type: String, enum: CATEGORIAS_MATRIZ, default: "leitoa" },
    raca: { type: String, trim: true, default: "" },
    dataNascimento: { type: Date, default: null },
    dataEntrada: { type: Date, default: Date.now },
    status: { type: String, enum: STATUS_MATRIZ, default: "ativa", index: true },
    dataSaida: { type: Date, default: null },
    motivoSaida: { type: String, trim: true, default: null },
    observacoes: { type: String, trim: true, default: "" },
    registradoPor: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

matrizSchema.index({ farm: 1, identificacao: 1 }, { unique: true });

export default mongoose.model("Matriz", matrizSchema);
