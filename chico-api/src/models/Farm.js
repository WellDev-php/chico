import mongoose from "mongoose";

const { Schema } = mongoose;

// A granja é o "tenant" do Chico. Tudo no app é escopado por ela.
const farmSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, "O nome da granja é obrigatório"],
      trim: true,
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    // Base para o requireStandardPlan / requirePlan que já existe no projeto
    plan: {
      type: String,
      enum: ["free", "standard", "premium"],
      default: "free",
    },
    isActive: { type: Boolean, default: true },
    // Granja de demonstração: aberta a visitantes e recriada periodicamente
    demo: { type: Boolean, default: false, index: true },
    demoRecriadaEm: { type: Date, default: null },
  },
  { timestamps: true },
);

export default mongoose.model("Farm", farmSchema);
