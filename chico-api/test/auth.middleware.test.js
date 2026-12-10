import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

import { authMiddleware } from "../src/middlewares/auth.middleware.js";
import userRepository from "../src/repositories/user.repository.js";
import User from "../src/models/User.js";
import { stub, fakeRes } from "./helpers.js";

const SECRET = "segredo-de-teste";
let restaurar = () => {};

beforeEach(() => {
  process.env.JWT_SECRET = SECRET;
});
afterEach(() => restaurar());

function usuario(extra = {}) {
  return {
    _id: "u1",
    farm: "farm-1",
    role: "worker",
    isActive: true,
    passwordChangedAfter: () => false,
    ...extra,
  };
}

function requisicao(token) {
  return { headers: token ? { authorization: `Bearer ${token}` } : {} };
}

async function executar(req) {
  const res = fakeRes();
  let chamouNext = false;
  await authMiddleware(req, res, () => {
    chamouNext = true;
  });
  return { res, chamouNext };
}

test("sem token responde 401", async () => {
  const { res, chamouNext } = await executar(requisicao());
  assert.equal(res.statusCode, 401);
  assert.equal(chamouNext, false);
});

test("token com assinatura inválida responde 401", async () => {
  const token = jwt.sign({ id: "u1" }, "outro-segredo");
  const { res } = await executar(requisicao(token));
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, "Token inválido ou expirado");
});

test("token válido injeta req.user e req.farmId (isolamento por granja)", async () => {
  restaurar = stub(userRepository, { findByIdForAuth: async () => usuario() });
  const req = requisicao(jwt.sign({ id: "u1" }, SECRET));
  const { res, chamouNext } = await executar(req);
  assert.equal(chamouNext, true);
  assert.equal(res.body, undefined);
  assert.equal(req.farmId, "farm-1");
  assert.equal(req.user._id, "u1");
});

test("usuário inativo é bloqueado", async () => {
  restaurar = stub(userRepository, {
    findByIdForAuth: async () => usuario({ isActive: false }),
  });
  const { res, chamouNext } = await executar(
    requisicao(jwt.sign({ id: "u1" }, SECRET)),
  );
  assert.equal(res.statusCode, 401);
  assert.equal(chamouNext, false);
});

test("token emitido antes da troca de senha é recusado", async () => {
  restaurar = stub(userRepository, {
    findByIdForAuth: async () => usuario({ passwordChangedAfter: () => true }),
  });
  const { res } = await executar(requisicao(jwt.sign({ id: "u1" }, SECRET)));
  assert.equal(res.statusCode, 401);
  assert.match(res.body.message, /Senha alterada/);
});

test("falha inesperada vira 500 sem vazar detalhes", async () => {
  restaurar = stub(userRepository, {
    findByIdForAuth: async () => {
      throw new Error("connection refused 10.0.0.5:27017");
    },
  });
  const erroOriginal = console.error;
  console.error = () => {};
  try {
    const { res } = await executar(requisicao(jwt.sign({ id: "u1" }, SECRET)));
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.message, "Erro interno do servidor");
  } finally {
    console.error = erroOriginal;
  }
});

test("o repositório de autenticação carrega passwordChangedAt", async () => {
  // Sem este select, a invalidação de tokens após troca de senha nunca dispara.
  let selecionado = null;
  const consulta = { select: (campos) => ((selecionado = campos), Promise.resolve(null)) };
  restaurar = stub(User, { findById: () => consulta });
  await userRepository.findByIdForAuth("u1");
  assert.equal(selecionado, "+passwordChangedAt");
});
