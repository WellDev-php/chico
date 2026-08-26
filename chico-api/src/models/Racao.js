import mongoose from "mongoose";

const { Schema } = mongoose;

// União das fases citadas no briefing (cadastro + relação por fase produtiva)
export const FASES_RACAO = [
  "pre_inicial",
  "inicial",
  "maternidade",
  "lactacao",
  "creche",
  "crescimento",
  "terminacao",
  "gestacao",
  "reproducao",
  "reposicao",
];

export const UNIDADES_RACAO = ["kg", "g", "ton", "saco"];

// Formulação (quando produzida na propriedade). Estruturada para suportar
// custo por ingrediente no futuro, sem migração.
const formulacaoSchema = new Schema(
  {
    descricao: { type: String, trim: true, default: null },
    ingredientes: {
      type: [
        {
          _id: false,
          nome: { type: String, trim: true },
          proporcao: { type: Number, min: 0 }, // % ou parte
          unidade: { type: String, default: null },
        },
      ],
      default: undefined,
    },
  },
  { _id: false },
);

const racaoSchema = new Schema(
  {
    farm: {
      type: Schema.Types.ObjectId,
      ref: "Farm",
      required: true,
      index: true,
    },

    codigo: { type: String, required: true, trim: true, uppercase: true },
    nome: {
      type: String,
      required: [true, "O nome da ração é obrigatório"],
      trim: true,
    },
    faseIndicada: { type: String, enum: FASES_RACAO, default: null, index: true },
    descricao: { type: String, trim: true, default: "" },

    fabricante: { type: String, trim: true, default: null }, // quando comercial
    formulacao: { type: formulacaoSchema, default: null }, // quando própria

    unidadeMedida: { type: String, enum: UNIDADES_RACAO, default: "kg" },

    // Preço de referência por unidade. O custo real por partida virá do módulo
    // de Estoque/Compras; aqui habilitamos estimativas de custo desde já.
    precoReferencia: { type: Number, default: null, min: 0 },

    observacoes: { type: String, trim: true, default: "" },

    // Soft delete
    ativa: { type: Boolean, default: true, index: true },
    desativadaEm: { type: Date, default: null },
    desativadaPor: { type: Schema.Types.ObjectId, ref: "User" },

    criadoPor: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

racaoSchema.index({ farm: 1, codigo: 1 }, { unique: true });
racaoSchema.index({ farm: 1, ativa: 1, faseIndicada: 1 });

export default mongoose.model("Racao", racaoSchema);