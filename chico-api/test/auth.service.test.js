import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

import authService from "../src/services/auth.service.js";
import userRepository from "../src/repositories/user.repository.js";
import farmRepository from "../src/repositories/farm.repository.js";
import { comStubs } from "./helpers.js";

beforeEach(() => {
  process.env.JWT_SECRET = "segredo-de-teste";
});

function usuario(extra = {}) {
  return {
    _id: "u1",
    name: "Ana",
    email: "ana@granja.com",
    role: "owner",
    farm: "f1",
    isActive: true,
    password: "hash",
    comparePassword: async (s) => s === "certa",
    toObject() {
      const { comparePassword, toObject, ...resto } = this;
      return { ...resto };
    },
    ...extra
  };
}

test("cadastro cria granja e dono, e não devolve a senha", async () => {
  const farm = { _id: "f1", save: async () => {}, deleteOne: async () => {} };
  await comStubs(
    [
      [farmRepository, { create: async () => farm }],
      [userRepository, { existsByEmail: async () => false, create: async (d) => usuario({ ...d, _id: "u1" }) }]
    ],
    async () => {
      const { user, token } = await authService.signup({
        name: "Ana",
        email: "ana@granja.com",
        password: "123456",
        farmName: "Sítio Boa Vista"
      });
      assert.equal(user.role, "owner");
      assert.equal(user.password, undefined);
      assert.equal(farm.owner, "u1");
      assert.equal(jwt.verify(token, "segredo-de-teste").farm, "f1");
    }
  );
});

test("cadastro com e-mail existente responde 409", async () => {
  await comStubs([[userRepository, { existsByEmail: async () => true }]], async () => {
    await assert.rejects(
      authService.signup({ name: "A", email: "a@a.com", password: "1", farmName: "F" }),
      { statusCode: 409 }
    );
  });
});

test("cadastro desfaz a granja se o usuário falhar", async () => {
  let granjaRemovida = false;
  const farm = { _id: "f1", save: async () => {}, deleteOne: async () => (granjaRemovida = true) };
  await comStubs(
    [
      [farmRepository, { create: async () => farm }],
      [
        userRepository,
        {
          existsByEmail: async () => false,
          create: async () => {
            throw new Error("validação");
          }
        }
      ]
    ],
    async () => {
      await assert.rejects(authService.signup({ name: "A", email: "a@a.com", password: "1", farmName: "F" }));
      assert.equal(granjaRemovida, true);
    }
  );
});

test("login: senha errada é 401 com a mesma mensagem de e-mail inexistente", async () => {
  await comStubs([[userRepository, { findByEmail: async () => usuario() }]], async () => {
    await assert.rejects(authService.login({ email: "ana@granja.com", password: "errada" }), {
      statusCode: 401,
      message: "E-mail ou senha inválidos"
    });
  });
  await comStubs([[userRepository, { findByEmail: async () => null }]], async () => {
    await assert.rejects(authService.login({ email: "x@x.com", password: "certa" }), {
      statusCode: 401,
      message: "E-mail ou senha inválidos"
    });
  });
});

test("login de conta desativada é 403", async () => {
  await comStubs([[userRepository, { findByEmail: async () => usuario({ isActive: false }) }]], async () => {
    await assert.rejects(authService.login({ email: "ana@granja.com", password: "certa" }), { statusCode: 403 });
  });
});

test("esqueci a senha não revela se o e-mail existe", async () => {
  await comStubs([[userRepository, { findByEmail: async () => null }]], async () => {
    assert.equal(await authService.forgotPassword({ email: "ninguem@x.com" }), undefined);
  });
});

test("redefinição com token inválido responde 400", async () => {
  await comStubs([[userRepository, { findByResetToken: async () => null }]], async () => {
    await assert.rejects(authService.resetPassword({ token: "abc", password: "nova" }), { statusCode: 400 });
  });
});
