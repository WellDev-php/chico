import { test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import { carregarParametros, handler } from "../src/lambda.js";

function ssmFalso(paginas) {
  const chamadas = [];
  return {
    chamadas,
    async send(comando) {
      chamadas.push(comando.input);
      return paginas[chamadas.length - 1];
    },
  };
}

test("carregarParametros lê todas as páginas e usa o fim do caminho como nome", async () => {
  delete process.env.CHICO_TESTE_A;
  delete process.env.CHICO_TESTE_B;
  const ssm = ssmFalso([
    { Parameters: [{ Name: "/chico/prod/CHICO_TESTE_A", Value: "a" }], NextToken: "p2" },
    { Parameters: [{ Name: "/chico/prod/CHICO_TESTE_B", Value: "b" }] },
  ]);

  const total = await carregarParametros("/chico/prod", ssm);

  assert.equal(total, 2);
  assert.equal(process.env.CHICO_TESTE_A, "a");
  assert.equal(process.env.CHICO_TESTE_B, "b");
  assert.equal(ssm.chamadas[0].WithDecryption, true);
  assert.equal(ssm.chamadas[1].NextToken, "p2");
});

test("carregarParametros não sobrescreve variável já definida", async () => {
  process.env.CHICO_TESTE_C = "local";
  const ssm = ssmFalso([{ Parameters: [{ Name: "/chico/prod/CHICO_TESTE_C", Value: "ssm" }] }]);

  const total = await carregarParametros("/chico/prod", ssm);

  assert.equal(total, 0);
  assert.equal(process.env.CHICO_TESTE_C, "local");
});

test("carregarParametros sem prefixo não chama o SSM", async () => {
  const ssm = ssmFalso([]);
  assert.equal(await carregarParametros(undefined, ssm), 0);
  assert.equal(ssm.chamadas.length, 0);
});

test("handler responde /health a partir de um evento do API Gateway (HTTP API)", async (t) => {
  delete process.env.SSM_PREFIX;
  process.env.MONGO_URI ??= "mongodb://teste/chico";
  t.mock.method(mongoose, "connect", async () => mongoose);

  const evento = {
    version: "2.0",
    routeKey: "$default",
    rawPath: "/health",
    rawQueryString: "",
    headers: { host: "api.exemplo.com", "x-forwarded-for": "203.0.113.7" },
    requestContext: {
      http: { method: "GET", path: "/health", sourceIp: "203.0.113.7" },
      stage: "$default",
    },
    isBase64Encoded: false,
  };

  const resposta = await handler(evento, {});

  assert.equal(resposta.statusCode, 200);
  assert.deepEqual(JSON.parse(resposta.body), { success: true, status: "ok" });
});
