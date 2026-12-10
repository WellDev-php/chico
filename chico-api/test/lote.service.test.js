import { test, afterEach } from "node:test";
import assert from "node:assert/strict";

import loteService from "../src/services/lote.service.js";
import loteRepository from "../src/repositories/lote.repository.js";
import movimentacaoRepository from "../src/repositories/LoteMovimentacao.repository.js";
import vacinacaoRepository from "../src/repositories/vacinacao.repository.js";
import fornecimentoRepository from "../src/repositories/fornecimento.repository.js";
import pesagemRepository from "../src/repositories/pesagem.repository.js";
import { stub } from "./helpers.js";

const FARM = "farm-1";
const USER = "user-1";
const restauradores = [];
afterEach(() => {
  while (restauradores.length) restauradores.pop()();
});

// Repositórios em memória: registram as chamadas sem tocar no banco.
function mockRepos({ lotes = {}, codigosExistentes = [], total = 0, carencias = {} } = {}) {
  const movimentacoes = [];
  const criados = [];
  restauradores.push(
    stub(loteRepository, {
      findByFarmAndId: async (farmId, id) =>
        farmId === FARM ? (lotes[id] ?? null) : null,
      findByFarmAndCodigo: async (_farmId, codigo) =>
        codigosExistentes.includes(codigo) ? { codigo } : null,
      countByFarmAndFase: async () => total,
      create: async (data) => {
        const lote = { _id: "novo", ...data };
        criados.push(lote);
        return lote;
      },
      aplicarDelta: async (_farmId, id, delta) => {
        const lote = lotes[id];
        if (!lote || lote.status !== "ativo") return null;
        if (lote.quantidadeAtual + delta < 0) return null;
        lote.quantidadeAtual += delta;
        return { ...lote };
      },
      save: async (doc) => doc,
    }),
    stub(movimentacaoRepository, {
      create: async (data) => {
        movimentacoes.push(data);
        return data;
      },
    }),
    stub(vacinacaoRepository, {
      carenciaAtivaLote: async (farmId, id) => (farmId === FARM ? (carencias[id] ?? null) : null),
    }),
  );
  return { movimentacoes, criados };
}

const loteValido = {
  nome: "Terminação galpão 2",
  fase: "terminacao",
  origem: "compra",
  quantidadeInicial: 40,
};

test("criar exige nome, fase e origem", async () => {
  mockRepos();
  await assert.rejects(loteService.criar(FARM, USER, { nome: "X" }), {
    statusCode: 400,
  });
});

test("criar rejeita fase e quantidade inválidas", async () => {
  mockRepos();
  await assert.rejects(
    loteService.criar(FARM, USER, { ...loteValido, fase: "engorda" }),
    { statusCode: 400, message: "Fase produtiva inválida" },
  );
  await assert.rejects(
    loteService.criar(FARM, USER, { ...loteValido, quantidadeInicial: 2.5 }),
    { statusCode: 400 },
  );
});

test("criar gera código sequencial por fase e registra a entrada inicial", async () => {
  const { movimentacoes, criados } = mockRepos({ total: 1 });
  const lote = await loteService.criar(FARM, USER, loteValido);

  assert.equal(lote.codigo, "T-002");
  assert.equal(criados[0].quantidadeAtual, 40);
  assert.equal(movimentacoes.length, 1);
  assert.equal(movimentacoes[0].tipo, "entrada_inicial");
  assert.equal(movimentacoes[0].quantidadeResultante, 40);
});

test("criar pula códigos já usados ao gerar automaticamente", async () => {
  mockRepos({ total: 0, codigosExistentes: ["T-001"] });
  const lote = await loteService.criar(FARM, USER, loteValido);
  assert.equal(lote.codigo, "T-002");
});

test("criar recusa código informado que já existe na granja", async () => {
  mockRepos({ codigosExistentes: ["T-010"] });
  await assert.rejects(
    loteService.criar(FARM, USER, { ...loteValido, codigo: "t-010" }),
    { statusCode: 409 },
  );
});

test("lote de origem de outra granja é rejeitado", async () => {
  mockRepos();
  await assert.rejects(
    loteService.criar(FARM, USER, { ...loteValido, lotesOrigem: ["de-outra-granja"] }),
    { statusCode: 400 },
  );
});

test("morte exige motivo e baixa o efetivo com delta negativo", async () => {
  const lotes = { L1: { _id: "L1", status: "ativo", quantidadeAtual: 10 } };
  const { movimentacoes } = mockRepos({ lotes });

  await assert.rejects(
    loteService.registrarMorte(FARM, USER, "L1", { quantidade: 1 }),
    { statusCode: 400 },
  );

  const atualizado = await loteService.registrarMorte(FARM, USER, "L1", {
    quantidade: 2,
    motivo: "Pneumonia",
  });
  assert.equal(atualizado.quantidadeAtual, 8);
  assert.equal(movimentacoes[0].tipo, "morte");
  assert.equal(movimentacoes[0].causaMorte, "outra");
  assert.equal(movimentacoes[0].quantidade, -2);
  assert.equal(movimentacoes[0].quantidadeResultante, 8);
});

test("movimentação não pode deixar o efetivo negativo", async () => {
  const lotes = { L1: { _id: "L1", status: "ativo", quantidadeAtual: 3 } };
  const { movimentacoes } = mockRepos({ lotes });
  await assert.rejects(
    loteService.registrarVenda(FARM, USER, "L1", { quantidade: 5 }),
    { statusCode: 400, message: /Quantidade insuficiente/ },
  );
  assert.equal(movimentacoes.length, 0);
});

test("lote finalizado não aceita movimentação", async () => {
  const lotes = { L1: { _id: "L1", status: "finalizado", quantidadeAtual: 3 } };
  mockRepos({ lotes });
  await assert.rejects(
    loteService.registrarEntrada(FARM, USER, "L1", { quantidade: 1 }),
    { statusCode: 409 },
  );
});

test("lote de outra granja responde 404", async () => {
  mockRepos();
  await assert.rejects(
    loteService.registrarAbate("outra-granja", USER, "L1", { quantidade: 1 }),
    { statusCode: 404 },
  );
});

test("transferência move animais entre lotes da mesma granja", async () => {
  const lotes = {
    A: { _id: "A", status: "ativo", quantidadeAtual: 10 },
    B: { _id: "B", status: "ativo", quantidadeAtual: 5 },
  };
  const { movimentacoes } = mockRepos({ lotes });

  const { origem, destino } = await loteService.transferir(FARM, USER, "A", {
    loteDestinoId: "B",
    quantidade: 4,
  });
  assert.equal(origem.quantidadeAtual, 6);
  assert.equal(destino.quantidadeAtual, 9);
  assert.deepEqual(
    movimentacoes.map((m) => m.tipo),
    ["transferencia_saida", "transferencia_entrada"],
  );
});

test("transferência para o próprio lote é recusada", async () => {
  mockRepos();
  await assert.rejects(
    loteService.transferir(FARM, USER, "A", { loteDestinoId: "A", quantidade: 1 }),
    { statusCode: 400 },
  );
});

test("transferência estorna a origem se o destino falhar", async () => {
  const lotes = {
    A: { _id: "A", status: "ativo", quantidadeAtual: 10 },
    B: { _id: "B", status: "cancelado", quantidadeAtual: 5 },
  };
  mockRepos({ lotes });
  await assert.rejects(
    loteService.transferir(FARM, USER, "A", { loteDestinoId: "B", quantidade: 4 }),
    { statusCode: 409 },
  );
  assert.equal(lotes.A.quantidadeAtual, 10);
});

test("morte com causa da lista; 'outra' exige descrição", async () => {
  const lotes = { L1: { _id: "L1", status: "ativo", quantidadeAtual: 10 } };
  const { movimentacoes } = mockRepos({ lotes });
  await assert.rejects(
    loteService.registrarMorte(FARM, USER, "L1", { quantidade: 1, causa: "gripe" }),
    { statusCode: 400, message: "Causa da morte inválida" },
  );
  await assert.rejects(
    loteService.registrarMorte(FARM, USER, "L1", { quantidade: 1, causa: "outra" }),
    { statusCode: 400 },
  );
  await loteService.registrarMorte(FARM, USER, "L1", { quantidade: 1, causa: "esmagamento" });
  assert.equal(movimentacoes[0].causaMorte, "esmagamento");
});

test("lote em carência não pode ser vendido nem abatido, mas pode ter morte", async () => {
  const lotes = { L1: { _id: "L1", status: "ativo", quantidadeAtual: 10 } };
  const carencias = {
    L1: { liberadoParaAbateEm: new Date("2026-12-20T12:00:00Z"), vacina: { nome: "Amoxicilina" } },
  };
  const { movimentacoes } = mockRepos({ lotes, carencias });
  await assert.rejects(loteService.registrarVenda(FARM, USER, "L1", { quantidade: 2 }), {
    statusCode: 409,
    message: /carência de Amoxicilina até 20\/12\/2026/,
  });
  await assert.rejects(loteService.registrarAbate(FARM, USER, "L1", { quantidade: 2 }), {
    statusCode: 409,
  });
  assert.equal(movimentacoes.length, 0);
  await loteService.registrarMorte(FARM, USER, "L1", { quantidade: 1, causa: "respiratoria" });
  assert.equal(lotes.L1.quantidadeAtual, 9);
});

test("indicadores do lote: mortalidade, causas, GMD e conversão alimentar", async () => {
  const lote = {
    _id: "L1",
    status: "ativo",
    quantidadeAtual: 37,
    pesoMedioInicial: 25,
    pesoMedioAtual: 95,
    diasDePermanencia: () => 92,
  };
  restauradores.push(
    stub(loteRepository, { findByFarmAndId: async () => lote }),
    stub(movimentacaoRepository, {
      listByLote: async () => [
        { tipo: "entrada_inicial", quantidade: 40 },
        { tipo: "morte", quantidade: -2, causaMorte: "respiratoria" },
        { tipo: "morte", quantidade: -1, causaMorte: "mordedura" },
      ],
    }),
    stub(pesagemRepository, {
      historicoLote: async () => [
        { data: new Date("2026-11-20"), pesoMedio: 82 },
        { data: new Date("2026-12-04"), pesoMedio: 95 },
      ],
    }),
    stub(fornecimentoRepository, {
      consumoPorDestino: async () => [{ totalFornecido: 5000 }, { totalFornecido: 1734 }],
    }),
    stub(vacinacaoRepository, { carenciaAtivaLote: async () => null }),
  );

  const ind = await loteService.indicadores(FARM, "L1");
  assert.equal(ind.animaisAlojados, 40);
  assert.equal(ind.mortes, 3);
  assert.equal(ind.mortalidadePct, 7.5);
  assert.deepEqual(ind.mortesPorCausa, { respiratoria: 2, mordedura: 1 });
  assert.equal(ind.gmdKg, 0.929);
  // 6734 kg de ração / (70 kg ganhos × 37 animais = 2590 kg) = 2,6
  assert.equal(ind.conversaoAlimentar, 2.6);
  assert.equal(ind.carencia, null);
});

test("mortalidade da granja no período", async () => {
  restauradores.push(
    stub(movimentacaoRepository, {
      mortesPorCausa: async () => [
        { _id: "respiratoria", quantidade: 4 },
        { _id: "esmagamento", quantidade: 2 },
      ],
    }),
    stub(loteRepository, { list: async () => [{ quantidadeAtual: 100 }, { quantidadeAtual: 94 }] }),
  );
  const r = await loteService.mortalidadeGranja(FARM, { dias: 30 });
  assert.equal(r.mortes, 6);
  assert.equal(r.mortalidadePct, 3);
  assert.equal(r.porCausa[0].causa, "respiratoria");
});
