import { test } from "node:test";
import assert from "node:assert/strict";

import baiaService from "../src/services/baia.service.js";
import baiaRepository from "../src/repositories/baia.repository.js";
import ocupacaoRepository from "../src/repositories/baiaOcupacao.repository.js";
import loteRepository from "../src/repositories/lote.repository.js";
import { colecao, comStubs } from "./helpers.js";

const FARM = "farm-1";

function cenario({ baias = [], lotes = [], ocupacoes = [] } = {}) {
  const b = colecao(baias);
  const o = colecao(ocupacoes);
  const repoBaia = {
    countByFarm: async () => b.itens.length,
    findByFarmAndCodigo: async (_f, codigo) => b.itens.find((x) => x.codigo === codigo) ?? null,
    findByFarmAndId: async (f, id) => (f === FARM ? b.porId(id) : null),
    create: b.criar,
    save: b.salvar,
    // Mesma regra da query atômica do repositório real
    ocuparVagas: async (_f, id, qtd) => {
      const x = b.porId(id);
      if (!x || !x.ativa || !["disponivel", "ocupada"].includes(x.status)) return null;
      if (x.quantidadeAtual + qtd > x.capacidadeMaxima) return null;
      x.quantidadeAtual += qtd;
      x.status = "ocupada";
      return x;
    },
    liberarVagas: async (_f, id, qtd) => {
      const x = b.porId(id);
      if (!x || x.quantidadeAtual < qtd) return null;
      x.quantidadeAtual -= qtd;
      return x;
    }
  };
  const repoOcupacao = {
    create: o.criar,
    save: o.salvar,
    findByFarmAndId: async (_f, id) => o.porId(id)
  };
  const repoLote = { findByFarmAndId: async (f, id) => (f === FARM ? (lotes.find((l) => l._id === id) ?? null) : null) };
  return {
    b,
    o,
    rodar: (fn) =>
      comStubs(
        [
          [baiaRepository, repoBaia],
          [ocupacaoRepository, repoOcupacao],
          [loteRepository, repoLote]
        ],
        fn
      )
  };
}

const baia = (extra = {}) => ({
  _id: "B1",
  codigo: "A-01",
  ativa: true,
  status: "disponivel",
  capacidadeMaxima: 10,
  quantidadeAtual: 0,
  estrutura: {},
  vagasDisponiveis() {
    return this.capacidadeMaxima - this.quantidadeAtual;
  },
  ...extra
});

test("criar valida finalidade e capacidade e gera código B-001", async () => {
  const c = cenario();
  await c.rodar(async () => {
    await assert.rejects(baiaService.criar(FARM, "u", { nome: "X", finalidade: "piscina", capacidadeMaxima: 5 }), { statusCode: 400 });
    await assert.rejects(baiaService.criar(FARM, "u", { nome: "X", finalidade: "creche", capacidadeMaxima: 0 }), { statusCode: 400 });
    const nova = await baiaService.criar(FARM, "u", { nome: "Creche 1", finalidade: "creche", capacidadeMaxima: 30 });
    assert.equal(nova.codigo, "B-001");
    assert.equal(nova.status, "disponivel");
  });
});

test("alojar respeita a capacidade da baia", async () => {
  const c = cenario({ baias: [baia({ quantidadeAtual: 8 })], lotes: [{ _id: "L1", status: "ativo" }] });
  await c.rodar(async () => {
    await assert.rejects(
      baiaService.alojarLote(FARM, "u", "B1", { loteId: "L1", quantidade: 3 }),
      { statusCode: 409, message: /comporta mais 2/ }
    );
    const { baia: atualizada, ocupacao } = await baiaService.alojarLote(FARM, "u", "B1", { loteId: "L1", quantidade: 2 });
    assert.equal(atualizada.quantidadeAtual, 10);
    assert.equal(ocupacao.status, "ativa");
  });
});

test("não aloja lote inativo nem em baia em limpeza", async () => {
  const c = cenario({
    baias: [baia({ status: "em_limpeza" })],
    lotes: [{ _id: "L1", status: "ativo" }, { _id: "L2", status: "finalizado" }]
  });
  await c.rodar(async () => {
    await assert.rejects(baiaService.alojarLote(FARM, "u", "B1", { loteId: "L2", quantidade: 1 }), { statusCode: 409 });
    await assert.rejects(
      baiaService.alojarLote(FARM, "u", "B1", { loteId: "L1", quantidade: 1 }),
      { statusCode: 409, message: /em_limpeza/ }
    );
  });
});

test("encerrar a última ocupação aplica a política pós-saída", async () => {
  const c = cenario({
    baias: [baia({ status: "ocupada", quantidadeAtual: 5 })],
    ocupacoes: [{ _id: "O1", baia: "B1", status: "ativa", quantidadeInicial: 5 }]
  });
  await c.rodar(async () => {
    const { baia: b, ocupacao } = await baiaService.encerrarOcupacao(FARM, "u", "B1", "O1", {
      politicaPosSaida: "em_limpeza"
    });
    assert.equal(b.quantidadeAtual, 0);
    assert.equal(b.status, "em_limpeza");
    assert.equal(ocupacao.status, "encerrada");
    await assert.rejects(baiaService.encerrarOcupacao(FARM, "u", "B1", "O1"), { statusCode: 409 });
  });
});

test("limpeza exige baia vazia; interdição não", async () => {
  const c = cenario({ baias: [baia({ status: "ocupada", quantidadeAtual: 3 })] });
  await c.rodar(async () => {
    await assert.rejects(baiaService.enviarParaLimpeza(FARM, "u", "B1"), { statusCode: 409 });
    const interditada = await baiaService.interditar(FARM, "u", "B1", { motivo: "Suspeita de PSA" });
    assert.equal(interditada.status, "interditada");
    const liberada = await baiaService.liberar(FARM, "u", "B1");
    assert.equal(liberada.status, "ocupada");
  });
});

test("capacidade não pode ficar abaixo da ocupação e finalidade só muda vazia", async () => {
  const c = cenario({ baias: [baia({ status: "ocupada", quantidadeAtual: 6 })] });
  await c.rodar(async () => {
    await assert.rejects(baiaService.atualizarDados(FARM, "B1", { capacidadeMaxima: 5 }), { statusCode: 409 });
    await assert.rejects(baiaService.atualizarDados(FARM, "B1", { finalidade: "creche" }), { statusCode: 409 });
    await assert.rejects(baiaService.desativar(FARM, "u", "B1"), { statusCode: 409 });
  });
});

test("baia de outra granja não é encontrada", async () => {
  const c = cenario({ baias: [baia()] });
  await c.rodar(async () => {
    await assert.rejects(baiaService.buscarPorId("farm-2", "B1"), { statusCode: 404 });
  });
});
