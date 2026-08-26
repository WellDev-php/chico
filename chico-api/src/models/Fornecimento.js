import mongoose from "mongoose";

const { Schema } = mongoose;

export const DESTINOS_FORNECIMENTO = ["lote", "baia", "animal"];
export const STATUS_FORNECIMENTO = ["ativa", "cancelada", "corrigida"];

// Controle de consumo (evolução futura). Hoje basta a quantidade fornecida;
// se sobra/desperdício forem informados, o consumo efetivo se calcula sozinho.
const consumoSchema = new Schema(
  {
    sobra: { type: Number, default: null, min: 0 },
    desperdicio: { type: Number, default: null, min: 0 },
    consumoEfetivo: { type: Number, default: null, min: 0 },
  },
  { _id: false },
);

const fornecimentoSchema = new Schema(
  {
    farm: {
      type: Schema.Types.ObjectId,
      ref: "Farm",
      required: true,
      index: true,
    },

    data: { type: Date, required: true, default: Date.now },
    horario: { type: String, default: null }, // "HH:MM", quando informado
    tipoFornecimento: { type: String, default: null }, // livre (não enumerado no briefing)

    racao: { type: Schema.Types.ObjectId, ref: "Racao", required: true, index: true },
    quantidadeFornecida: { type: Number, required: true, min: 0 },
    unidadeMedida: { type: String, default: "kg" },

    // Destino: pelo menos um de lote/baia/animal (validado no service)
    destino: { type: String, enum: DESTINOS_FORNECIMENTO, required: true },
    lote: { type: Schema.Types.ObjectId, ref: "Lote", default: null, index: true },
    baia: { type: Schema.Types.ObjectId, ref: "Baia", default: null, index: true },
    animal: { type: Schema.Types.ObjectId, ref: "Animal", default: null, index: true },
    animalIdentificacao: { type: String, trim: true, default: null },

    consumo: { type: consumoSchema, default: () => ({}) },

    // Snapshot de custo no momento do fornecimento (preço muda no tempo)
    precoUnitarioMomento: { type: Number, default: null, min: 0 },
    custoEstimado: { type: Number, default: null, min: 0 },

    observacoes: { type: String, trim: true, default: "" },
    responsavel: { type: Schema.Types.ObjectId, ref: "User" },

    status: { type: String, enum: STATUS_FORNECIMENTO, default: "ativa", index: true },

    corrigeFornecimento: { type: Schema.Types.ObjectId, ref: "Fornecimento", default: null },
    motivoCancelamento: { type: String, default: null },
    canceladaPor: { type: Schema.Types.ObjectId, ref: "User" },
    corrigidaPor: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

// Índices voltados a consumo por lote/baia/animal e por ração ao longo do tempo
fornecimentoSchema.index({ farm: 1, lote: 1, status: 1, data: 1 });
fornecimentoSchema.index({ farm: 1, baia: 1, status: 1, data: 1 });
fornecimentoSchema.index({ farm: 1, animal: 1, status: 1, data: 1 });
fornecimentoSchema.index({ farm: 1, racao: 1, data: -1 });

export default mongoose.model("Fornecimento", fornecimentoSchema);