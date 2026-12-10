import mongoose from "mongoose";

const { Schema } = mongoose;

// Duração média da gestação suína: 114 dias (3 meses, 3 semanas e 3 dias).
export const DIAS_GESTACAO = 114;
export const TIPOS_COBERTURA = ["natural", "inseminacao"];
// em_andamento: coberta, aguardando diagnóstico
// confirmada: diagnóstico positivo (ultrassom ou não retorno ao cio)
// vazia: diagnóstico negativo / repetiu cio
// aborto, parida: encerramentos
export const STATUS_GESTACAO = ["em_andamento", "confirmada", "vazia", "aborto", "parida"];
export const STATUS_GESTACAO_ABERTA = ["em_andamento", "confirmada"];

const gestacaoSchema = new Schema(
  {
    farm: { type: Schema.Types.ObjectId, ref: "Farm", required: true, index: true },
    matriz: { type: Schema.Types.ObjectId, ref: "Matriz", required: true, index: true },
    tipoCobertura: { type: String, enum: TIPOS_COBERTURA, default: "inseminacao" },
    reprodutorIdentificacao: { type: String, trim: true, default: null },
    dataCobertura: { type: Date, required: true },
    previsaoParto: { type: Date, required: true },
    status: { type: String, enum: STATUS_GESTACAO, default: "em_andamento", index: true },
    dataDiagnostico: { type: Date, default: null },
    dataEncerramento: { type: Date, default: null },
    parto: { type: Schema.Types.ObjectId, ref: "Parto", default: null },
    observacoes: { type: String, trim: true, default: "" },
    registradoPor: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

gestacaoSchema.index({ farm: 1, status: 1, previsaoParto: 1 });

export default mongoose.model("Gestacao", gestacaoSchema);
