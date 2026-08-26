import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const { Schema } = mongoose;

// Papéis de acesso dentro de uma granja (base do RBAC)
const ROLES = ["owner", "manager", "worker"];

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, "O nome é obrigatório"],
      trim: true,
      minlength: [2, "O nome deve ter ao menos 2 caracteres"],
    },
    email: {
      type: String,
      required: [true, "O e-mail é obrigatório"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "E-mail inválido"],
    },
    password: {
      type: String,
      required: [true, "A senha é obrigatória"],
      minlength: [8, "A senha deve ter ao menos 8 caracteres"],
      select: false, // nunca volta em queries por padrão
    },
    role: {
      type: String,
      enum: ROLES,
      default: "owner",
    },
    // Chave do isolamento multi-granja: todo usuário pertence a uma granja
    farm: {
      type: Schema.Types.ObjectId,
      ref: "Farm",
      required: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    // Reset de senha: guardamos o HASH do token, nunca o token cru
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    // Usado para invalidar JWTs emitidos antes de uma troca de senha
    passwordChangedAt: { type: Date, select: false },
  },
  { timestamps: true },
);

// Faz o hash da senha sempre que ela for definida/alterada
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  // Em troca de senha (não no signup), marca o instante da mudança.
  // -1s garante que um token emitido logo após não seja invalidado por race.
  if (!this.isNew) {
    this.passwordChangedAt = new Date(Date.now() - 1000);
  }
  next();
});

userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Gera o token de reset: retorna o token CRU (vai por e-mail) e guarda só o hash
userSchema.methods.createPasswordResetToken = function () {
  const resetToken = crypto.randomBytes(32).toString("hex");
  this.passwordResetToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");
  this.passwordResetExpires = Date.now() + 30 * 60 * 1000; // 30 minutos
  return resetToken;
};

// True se a senha mudou DEPOIS do token JWT ser emitido
userSchema.methods.passwordChangedAfter = function (jwtTimestamp) {
  if (!this.passwordChangedAt) return false;
  const changedTs = Math.floor(this.passwordChangedAt.getTime() / 1000);
  return jwtTimestamp < changedTs;
};

export const USER_ROLES = ROLES;
export default mongoose.model("User", userSchema);
