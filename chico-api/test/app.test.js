import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

import app from "../src/app.js";

test("GET /health responde ok sem autenticação", async () => {
  const res = await request(app).get("/health");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { success: true, status: "ok" });
});

test("rota inexistente devolve 404 em JSON", async () => {
  const res = await request(app).get("/nao-existe");
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
});

test("JSON malformado devolve 400 com mensagem clara", async () => {
  const res = await request(app)
    .post("/auth/login")
    .set("Content-Type", "application/json")
    .send('{"email": ');
  assert.equal(res.status, 400);
  assert.match(res.body.message, /JSON inválido/);
});

test("rotas protegidas exigem token", async () => {
  for (const rota of ["/lotes", "/baias", "/pesagens", "/vacinas"]) {
    const res = await request(app).get(rota);
    assert.equal(res.status, 401, rota);
    assert.equal(res.body.success, false);
  }
});

test("entrada de visitante fica desligada sem DEMO_ENABLED", async () => {
  const anterior = process.env.DEMO_ENABLED;
  delete process.env.DEMO_ENABLED;
  try {
    const res = await request(app).post("/auth/demo");
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  } finally {
    if (anterior !== undefined) process.env.DEMO_ENABLED = anterior;
  }
});
