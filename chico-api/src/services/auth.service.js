import jwt from "jsonwebtoken";
import crypto from "crypto";

import userRepository from "../repositories/user.repository.js";
import farmRepository from "../repositories/farm.repository.js";
import AppError from "../utils/appError.utils.js";
import { sendPasswordResetEmail } from "../utils/sendEmail.utils.js";

// O token carrega farm e role: base para o isolamento por granja e o RBAC.
const signToken = (user) =>
  jwt.sign(
    { id: user._id, farm: user.farm, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
  );

// Remove campos sensíveis antes de devolver o usuário na resposta
const sanitize = (user) => {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.password;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  delete obj.passwordChangedAt;
  delete obj.__v;
  return obj;
};

class AuthService {
  // Cria o dono + a granja dele no mesmo fluxo de onboarding
  async signup({ name, email, password, farmName }) {
    if (!name || !email || !password || !farmName) {
      throw new AppError(
        "Nome, e-mail, senha e nome da granja são obrigatórios",
        400,
      );
    }

    const exists = await userRepository.existsByEmail(email);
    if (exists) {
      throw new AppError("Já existe uma conta com este e-mail", 409);
    }

    // 1. cria a granja (tenant)
    const farm = await farmRepository.create({ name: farmName });

    let user;
    try {
      // 2. cria o usuário dono, já vinculado à granja
      user = await userRepository.create({
        name,
        email,
        password,
        role: "owner",
        farm: farm._id,
      });
    } catch (err) {
      // rollback manual: remove a granja órfã se o usuário falhar.
      // (Se seu Mongo for replica set, prefira uma transação aqui.)
      await farm.deleteOne();
      throw err;
    }

    // 3. amarra o dono na granja
    farm.owner = user._id;
    await farm.save();

    const token = signToken(user);
    return { user: sanitize(user), token };
  }

  async login({ email, password }) {
    if (!email || !password) {
      throw new AppError("E-mail e senha são obrigatórios", 400);
    }

    const user = await userRepository.findByEmail(email, {
      withPassword: true,
    });

    // Mensagem genérica de propósito: não revela se o e-mail existe (anti-enumeração)
    if (!user || !(await user.comparePassword(password))) {
      throw new AppError("E-mail ou senha inválidos", 401);
    }
    if (!user.isActive) {
      throw new AppError("Conta desativada. Contate o suporte.", 403);
    }

    const token = signToken(user);
    return { user: sanitize(user), token };
  }

  // Etapa 1 do reset: gera token e dispara e-mail
  async forgotPassword({ email }) {
    if (!email) throw new AppError("Informe o e-mail", 400);

    const user = await userRepository.findByEmail(email);
    // Sempre responde igual no controller, exista ou não o e-mail (anti-enumeração)
    if (!user) return;

    const rawToken = user.createPasswordResetToken();
    await userRepository.save(user); // valida só o necessário no save

    try {
      await sendPasswordResetEmail(user.email, rawToken);
    } catch (err) {
      // Se o envio falhar, limpa o token para não deixar a conta "presa"
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await userRepository.save(user);
      throw new AppError(
        "Não foi possível enviar o e-mail. Tente novamente.",
        500,
      );
    }
  }

  // Etapa 2 do reset: valida o token e grava a nova senha
  async resetPassword({ token, password }) {
    if (!token || !password) {
      throw new AppError("Token e nova senha são obrigatórios", 400);
    }

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    const user = await userRepository.findByResetToken(hashedToken);
    if (!user) {
      throw new AppError("Token inválido ou expirado", 400);
    }

    user.password = password; // o pre-save faz o hash
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await userRepository.save(user);

    const jwtToken = signToken(user);
    return { user: sanitize(user), token: jwtToken };
  }

  // Usado pela rota /me (perfil do usuário logado)
  async getMe(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw new AppError("Usuário não encontrado", 404);
    return sanitize(user);
  }
}

export default new AuthService();
