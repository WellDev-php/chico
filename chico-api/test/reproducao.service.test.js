import { test } from "node:test";
import assert from "node:assert/strict";

import reproducaoService from "../src/services/reproducao.service.js";
import partoService from "../src/services/parto.service.js";
import loteService from "../src/services/lote.service.js";
import matrizRepository from "../src/repositories/matriz.repository.js";
import gestacaoRepository from "../src/repositories/gestacao.repository.js";
import partoRepository from "../src/repositories/parto.repository.js";
import loteRepository from "../src/repositories/lote.repository.js";
import { colecao, comStubs } from "./helpers.js";

const FARM = "farm-1";
const DIA = 86_400_000;

function cenario({ matrizes = [], gestacoes = [], partos = [] } = {}) {
  const m = colecao(matrizes);
  const g = colecao(gestacoes);
  const p = colecao(partos);
  const abertas = () => g.itens.filter((x) => ["em_andamento", "confirmada"].includes(x.status));
  const stubs = [
    [
      matrizRepository,
      {
        create: m.criar,
        save: m.salvar,
        findByFarmAndId: async (f, id) => (f === FARM ? m.porId(id) : null),
        findByFarmAndIdentificacao: async (_f, ident) =>
          m.itens.find((x) => x.identificacao === String(ident).toUpperCase()) ?? null,
        list: async () => m.itens.map((x) => ({ ...x, toObject: () => ({ ...x }) }))
      }
    ],
    [
      gestacaoRepository,
      {
        create: g.criar,
        save: g.salvar,
        findByFarmAndId: async (_f, id) => g.porId(id),
        findAbertaDaMatriz: async (_f, matrizId) =>
          abertas().find((x) => String(x.matriz) === String(matrizId)) ?? null,
        listAbertasDaGranja: async () =>
          abertas()
            .sort((a, b) => a.previsaoParto - b.previsaoParto)
            .map((x) => ({ ...x, matriz: m.porId(x.matriz) ?? x.matriz })),
        listByMatriz: async () => []
      }
    ],
    [
      partoRepository,
      {
        create: p.criar,
        save: p.salvar,
        historicoMatriz: async () => [],
        findManyByFarmAndIds: async (f, ids) =>
          f === FARM ? p.itens.filter((x) => ids.includes(String(x._id))) : []
      }
    ]
  ];
  return { m, g, p, rodar: (fn) => comStubs(stubs, fn) };
}

const matriz = (extra = {}) => ({ _id: "M1", identificacao: "M-102", categoria: "leitoa", status: "ativa", ...extra });

test("cadastro de matriz: brinco obrigatório, único e em maiúsculas", async () => {
  const c = cenario({ matrizes: [matriz()] });
  await c.rodar(async () => {
    await assert.rejects(reproducaoService.cadastrarMatriz(FARM, "u", {}), { statusCode: 400 });
    await assert.rejects(reproducaoService.cadastrarMatriz(FARM, "u", { identificacao: "m-102" }), {
      statusCode: 409
    });
    const nova = await reproducaoService.cadastrarMatriz(FARM, "u", { identificacao: " m-210 " });
    assert.equal(nova.identificacao, "M-210");
    assert.equal(nova.categoria, "leitoa");
  });
});

test("cobertura abre gestação com previsão de parto em 114 dias", async () => {
  const c = cenario({ matrizes: [matriz()] });
  await c.rodar(async () => {
    const g = await reproducaoService.registrarCobertura(FARM, "u", "M1", {
      data: "2026-09-01T10:00:00Z",
      tipoCobertura: "inseminacao"
    });
    assert.equal(g.status, "em_andamento");
    assert.equal(g.previsaoParto.toISOString(), "2026-12-24T10:00:00.000Z");
    await assert.rejects(reproducaoService.registrarCobertura(FARM, "u", "M1", {}), {
      statusCode: 409
    });
  });
});

test("cobertura recusa data futura e matriz fora do plantel", async () => {
  const c = cenario({ matrizes: [matriz(), matriz({ _id: "M2", status: "descartada" })] });
  await c.rodar(async () => {
    await assert.rejects(
      reproducaoService.registrarCobertura(FARM, "u", "M1", { data: new Date(Date.now() + 2 * DIA) }),
      { statusCode: 400 }
    );
    await assert.rejects(reproducaoService.registrarCobertura(FARM, "u", "M2", {}), { statusCode: 409 });
  });
});

test("diagnóstico: positivo confirma; negativo libera para nova cobertura", async () => {
  const c = cenario({
    matrizes: [matriz()],
    gestacoes: [{ _id: "G1", matriz: "M1", status: "em_andamento", previsaoParto: new Date() }]
  });
  await c.rodar(async () => {
    await assert.rejects(reproducaoService.diagnosticar(FARM, "G1", { resultado: "talvez" }), {
      statusCode: 400
    });
    const confirmada = await reproducaoService.diagnosticar(FARM, "G1", { resultado: "positivo" });
    assert.equal(confirmada.status, "confirmada");
    const vazia = await reproducaoService.diagnosticar(FARM, "G1", { resultado: "negativo" });
    assert.equal(vazia.status, "vazia");
    await assert.rejects(reproducaoService.diagnosticar(FARM, "G1", { resultado: "positivo" }), {
      statusCode: 409
    });
    const nova = await reproducaoService.registrarCobertura(FARM, "u", "M1", {});
    assert.equal(nova.status, "em_andamento");
  });
});

test("partos previstos: só gestações abertas até o limite, em ordem de data", async () => {
  const agora = Date.now();
  const c = cenario({
    matrizes: [matriz(), matriz({ _id: "M2", identificacao: "M-7" })],
    gestacoes: [
      { _id: "G1", matriz: "M1", status: "confirmada", previsaoParto: new Date(agora + 3 * DIA) },
      { _id: "G2", matriz: "M2", status: "confirmada", previsaoParto: new Date(agora + 30 * DIA) },
      { _id: "G3", matriz: "M2", status: "parida", previsaoParto: new Date(agora + 1 * DIA) }
    ]
  });
  await c.rodar(async () => {
    const previstos = await reproducaoService.partosPrevistos(FARM, { dias: 7 });
    assert.equal(previstos.length, 1);
    assert.equal(previstos[0].matriz.identificacao, "M-102");
    assert.equal(previstos[0].diasParaParto, 3);
  });
});

test("parto de matriz cadastrada (pelo brinco) encerra a gestação e promove a leitoa", async () => {
  const c = cenario({
    matrizes: [matriz()],
    gestacoes: [{ _id: "G1", matriz: "M1", status: "confirmada", previsaoParto: new Date() }]
  });
  await c.rodar(async () => {
    const parto = await partoService.registrar(FARM, "u", {
      matrizIdentificacao: "m-102",
      inicio: "2026-12-01T08:00:00Z",
      leitegada: { nascidosVivos: 12 }
    });
    assert.equal(parto.matriz, "M1");
    assert.equal(parto.gestacao, "G1");
    assert.equal(c.g.porId("G1").status, "parida");
    assert.equal(c.m.porId("M1").categoria, "matriz");
  });
});

test("parto de matriz descartada é recusado", async () => {
  const c = cenario({ matrizes: [matriz({ status: "descartada" })] });
  await c.rodar(async () => {
    await assert.rejects(
      partoService.registrar(FARM, "u", { matrizId: "M1", inicio: "2026-12-01T08:00:00Z" }),
      { statusCode: 409 }
    );
  });
});

test("saída da matriz encerra a gestação aberta", async () => {
  const c = cenario({
    matrizes: [matriz()],
    gestacoes: [{ _id: "G1", matriz: "M1", status: "confirmada", previsaoParto: new Date() }]
  });
  await c.rodar(async () => {
    await assert.rejects(reproducaoService.registrarSaida(FARM, "u", "M1", { tipo: "vendida" }), {
      statusCode: 400
    });
    const m = await reproducaoService.registrarSaida(FARM, "u", "M1", { tipo: "descartada", motivo: "Baixa produtividade" });
    assert.equal(m.status, "descartada");
    assert.equal(c.g.porId("G1").status, "vazia");
  });
});

test("listagem mostra a situação reprodutiva de cada matriz", async () => {
  const cobertura = new Date(Date.now() - 40 * DIA);
  const c = cenario({
    matrizes: [matriz(), matriz({ _id: "M2", identificacao: "M-7" })],
    gestacoes: [
      { _id: "G1", matriz: "M1", status: "confirmada", dataCobertura: cobertura, previsaoParto: new Date(cobertura.getTime() + 114 * DIA) }
    ]
  });
  await c.rodar(async () => {
    const lista = await reproducaoService.listarMatrizes(FARM);
    assert.equal(lista[0].gestacao.diasDeGestacao, 40);
    assert.equal(lista[0].gestacao.diasParaParto, 74);
    assert.equal(lista[1].gestacao, null);
  });
});

// ---------------- Desmame ----------------

function cenarioDesmame(partos) {
  const c = cenario({ partos });
  let criado = null;
  const extras = [
    [
      loteService,
      {
        criar: async (_f, _u, dados) => {
          criado = { _id: "L-novo", codigo: "C-001", ...dados };
          return criado;
        }
      }
    ],
    [loteRepository, { save: async (doc) => doc }]
  ];
  return { ...c, criado: () => criado, rodar: (fn) => c.rodar(() => comStubs(extras, fn)) };
}

const parto = (id, vivos, inicio, extra = {}) => ({
  _id: id,
  status: "ativa",
  matrizIdentificacao: id,
  inicio: new Date(inicio),
  lote: "MAT-1",
  leitegada: { nascidosVivos: vivos },
  desmame: null,
  ...extra
});

test("desmame junta leitegadas num lote de creche com idade e mortalidade na maternidade", async () => {
  const c = cenarioDesmame([parto("P1", 12, "2026-11-01T08:00:00Z"), parto("P2", 10, "2026-11-03T08:00:00Z")]);
  await c.rodar(async () => {
    const lote = await reproducaoService.desmamar(FARM, "u", {
      partoIds: ["P1", "P2"],
      quantidade: 20,
      pesoMedio: 6.8,
      data: "2026-11-25T08:00:00Z"
    });
    const dados = c.criado();
    assert.equal(dados.fase, "creche");
    assert.equal(dados.origem, "nascimento");
    assert.equal(dados.quantidadeInicial, 20);
    assert.equal(dados.pesoMedioInicial, 6.8);
    assert.deepEqual(dados.lotesOrigem, ["MAT-1"]);
    assert.equal(lote.desmame.idadeMediaDias, 23);
    assert.equal(lote.desmame.nascidosVivos, 22);
    assert.equal(lote.desmame.mortalidadeMaternidadePct, 9.1);
    assert.equal(c.p.porId("P1").desmame.lote, "L-novo");
  });
});

test("desmame recusa mais leitões que os nascidos vivos e leitegada já desmamada", async () => {
  const c = cenarioDesmame([
    parto("P1", 12, "2026-11-01T08:00:00Z"),
    parto("P2", 10, "2026-11-01T08:00:00Z", { desmame: { data: new Date(), lote: "X" } })
  ]);
  await c.rodar(async () => {
    await assert.rejects(reproducaoService.desmamar(FARM, "u", { partoIds: ["P1"], quantidade: 13 }), {
      statusCode: 400,
      message: /nascidos vivos \(12\)/
    });
    await assert.rejects(reproducaoService.desmamar(FARM, "u", { partoIds: ["P1", "P2"], quantidade: 5 }), {
      statusCode: 409
    });
    await assert.rejects(reproducaoService.desmamar(FARM, "u", { partoIds: [], quantidade: 5 }), {
      statusCode: 400
    });
    await assert.rejects(reproducaoService.desmamar(FARM, "u", { partoIds: ["P9"], quantidade: 5 }), {
      statusCode: 404
    });
  });
});
