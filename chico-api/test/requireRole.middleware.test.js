import { test } from "node:test";
import assert from "node:assert/strict";

import { requireRole } from "../src/middlewares/requireRole.middleware.js";
import { fakeRes } from "./helpers.js";

function executar(user, ...papeis) {
  const res = fakeRes();
  let chamouNext = false;
  requireRole(...papeis)({ user }, res, () => {
    chamouNext = true;
  });
  return { res, chamouNext };
}

test("sem usuário autenticado responde 401", () => {
  const { res, chamouNext } = executar(undefined, "owner");
  assert.equal(res.statusCode, 401);
  assert.equal(chamouNext, false);
});

test("papel fora da lista responde 403", () => {
  const { res, chamouNext } = executar({ role: "worker" }, "owner", "manager");
  assert.equal(res.statusCode, 403);
  assert.equal(chamouNext, false);
});

test("papel permitido segue para o próximo handler", () => {
  const { chamouNext } = executar({ role: "manager" }, "owner", "manager");
  assert.equal(chamouNext, true);
});
