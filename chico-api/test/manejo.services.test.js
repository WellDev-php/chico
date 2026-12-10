// Pesagem, vacinação, ração/fornecimento e parto: registros de manejo.
import { test } from "node:test";
import assert from "node:assert/strict";

import pesagemService from "../src/services/pesagem.service.js";
import vacinacaoService from "../src/services/vacinacao.service.js";
import fornecimentoService from "../src/services/fornecimento.service.js";
import racaoService from "../src/services/racao.service.js";
import partoService from "../src/services/parto.service.js";
import loteService from "../src/services/lote.service.js";
import loteRepository from "../src/repositories/lote.repository.js";
import baiaRepository from "../src/repositories/baia.repository.js";
import pesagemRepository from "../src/repositories/pesagem.repository.js";
import vacinacaoRepository from "../src/repositories/vacinacao.repository.js";
import racaoRepository from "../src/repositories/racao.repository.js";
import fornecimentoRepository from "../src/repositories/fornecimento.repository.js";
import partoRepository from "../src/repositories/parto.repository.js";
import matrizRepository from "../src/repositories/matriz.repository.js";
import { colecao, comStubs, stub } from "./helpers.js";

const FARM = "farm-1";
const LOTE = { _id: "L1", status: "ativo", fase: "terminacao", quantidadeAtual: 40 };

const repoLote = {
  findByFarmAndId: async (f, id) => (f === FARM && id === "L1" ? LOTE : null)
};
const repoBaia = { findByFarmAndId: async () => null };

// ---------------- Pesagem ----------------

test("pesagem por lote calcula média a partir das amostras e atualiza o lote", async () => {
  const p = colecao();
  let pesoAtualizado = null;
  await comStubs(
    [
      [loteRepository, repoLote],
      [baiaRepository, repoBaia],
      [pesagemRepository, { create: p.criar, ultimaAtivaLote: async () => p.itens.at(-1) }],
      [loteService, { atualizarPesoMedio: async (_f, _l, peso) => (pesoAtualizado = peso) }]
    ],
    async () => {
      const pesagem = await pesagemService.registrar(FARM, "u", {
        tipo: "lote",
        fase: "terminacao",
        loteId: "L1",
        amostras: [100, 104, 102.5]
      });
      assert.equal(pesagem.quantidadeAnimaisPesados, 3);
      assert.equal(pesagem.pesoMedio, 102.167);
      assert.equal(pesoAtualizado, 102.167);
    }
  );
});

test("pesagem rejeita amostra inválida, fase inválida e individual sem animal", async () => {
  await comStubs(
    [
      [loteRepository, repoLote],
      [baiaRepository, repoBaia]
    ],
    async () => {
      const base = { tipo: "lote", fase: "terminacao", loteId: "L1" };
      await assert.rejects(pesagemService.registrar(FARM, "u", { ...base, amostras: [100, 0] }), { statusCode: 400 });
      await assert.rejects(pesagemService.registrar(FARM, "u", { ...base, fase: "engorda" }), { statusCode: 400 });
      await assert.rejects(
        pesagemService.registrar(FARM, "u", { tipo: "individual", fase: "terminacao", peso: 90 }),
        { statusCode: 400 }
      );
    }
  );
});

test("ganho médio diário (GMD) entre pesagens", () => {
  const d = (s) => new Date(s);
  const evolucao = pesagemService._calcularEvolucao([
    { _id: "a", data: d("2026-11-01"), pesoMedio: 60 },
    { _id: "b", data: d("2026-11-21"), pesoMedio: 78 }
  ]);
  assert.equal(evolucao[0].dias, 20);
  assert.equal(evolucao[0].gmdKg, 0.9);
});

// ---------------- Vacinação ----------------

test("vacinação por lote assume o efetivo do lote e agenda o reforço", async () => {
  const v = colecao();
  await comStubs(
    [
      [loteRepository, repoLote],
      [baiaRepository, repoBaia],
      [vacinacaoRepository, { create: v.criar }]
    ],
    async () => {
      const vac = await vacinacaoService.registrar(FARM, "u", {
        alvo: "lote",
        tipo: "preventiva",
        loteId: "L1",
        viaAplicacao: "intramuscular",
        data: "2026-12-01T12:00:00Z",
        vacina: { nome: "Circovírus" },
        dose: 2,
        unidadeDose: "ml",
        reforco: { necessario: true, intervaloDias: 21 },
        carenciaDias: 7
      });
      assert.equal(vac.quantidadeAnimais, 40);
      assert.equal(vac.liberadoParaAbateEm.toISOString(), "2026-12-08T12:00:00.000Z");
      assert.equal(vac.doseTotal, 80);
      assert.equal(vac.reforco.situacao, "pendente");
      assert.equal(vac.reforco.dataPrevista.toISOString(), "2026-12-22T12:00:00.000Z");
    }
  );
});

test("vacinação exige nome da vacina, unidade da dose e via válida", async () => {
  await comStubs(
    [
      [loteRepository, repoLote],
      [baiaRepository, repoBaia]
    ],
    async () => {
      const base = { alvo: "lote", tipo: "preventiva", loteId: "L1", viaAplicacao: "oral", vacina: { nome: "X" } };
      await assert.rejects(vacinacaoService.registrar(FARM, "u", { ...base, vacina: {} }), { statusCode: 400 });
      await assert.rejects(vacinacaoService.registrar(FARM, "u", { ...base, dose: 2 }), { statusCode: 400 });
      await assert.rejects(vacinacaoService.registrar(FARM, "u", { ...base, viaAplicacao: "nasal" }), { statusCode: 400 });
    }
  );
});

test("reforço só pode ser aplicado uma vez", async () => {
  const original = {
    _id: "V1",
    status: "ativa",
    alvo: "lote",
    tipo: "preventiva",
    lote: "L1",
    viaAplicacao: "oral",
    quantidadeAnimais: 40,
    vacina: { toObject: () => ({ nome: "Micoplasma" }) },
    reforco: { necessario: true, situacao: "pendente" }
  };
  const v = colecao([original]);
  await comStubs(
    [
      [loteRepository, repoLote],
      [baiaRepository, repoBaia],
      [vacinacaoRepository, { create: v.criar, save: v.salvar, findByFarmAndId: async (_f, id) => v.porId(id) }]
    ],
    async () => {
      const { reforco } = await vacinacaoService.aplicarReforco(FARM, "u", "V1", {});
      assert.equal(reforco.tipo, "reforco");
      assert.equal(original.reforco.situacao, "realizado");
      await assert.rejects(vacinacaoService.aplicarReforco(FARM, "u", "V1", {}), { statusCode: 409 });
    }
  );
});

// ---------------- Ração e fornecimento ----------------

test("fornecimento calcula consumo efetivo e custo pelo preço da ração", async () => {
  const f = colecao();
  const racao = { _id: "R1", ativa: true, precoReferencia: 2.5, unidadeMedida: "kg" };
  await comStubs(
    [
      [loteRepository, repoLote],
      [racaoRepository, { findByFarmAndId: async () => racao }],
      [fornecimentoRepository, { create: f.criar }]
    ],
    async () => {
      const forn = await fornecimentoService.registrar(FARM, "u", {
        destino: "lote",
        loteId: "L1",
        racaoId: "R1",
        quantidadeFornecida: 120,
        consumo: { sobra: 8, desperdicio: 2 }
      });
      assert.equal(forn.consumo.consumoEfetivo, 110);
      assert.equal(forn.custoEstimado, 300);
      assert.equal(forn.unidadeMedida, "kg");
    }
  );
});

test("ração desativada não pode ser fornecida", async () => {
  await comStubs(
    [[racaoRepository, { findByFarmAndId: async () => ({ _id: "R1", ativa: false }) }]],
    async () => {
      await assert.rejects(
        fornecimentoService.registrar(FARM, "u", { destino: "lote", loteId: "L1", racaoId: "R1", quantidadeFornecida: 10 }),
        { statusCode: 409 }
      );
    }
  );
});

test("cadastro de ração gera código RAC-001 e valida unidade", async () => {
  const r = colecao();
  await comStubs(
    [
      [
        racaoRepository,
        { countByFarm: async () => 0, findByFarmAndCodigo: async () => null, create: r.criar }
      ]
    ],
    async () => {
      const racao = await racaoService.cadastrar(FARM, "u", { nome: "Crescimento 1" });
      assert.equal(racao.codigo, "RAC-001");
      assert.equal(racao.unidadeMedida, "kg");
      await assert.rejects(racaoService.cadastrar(FARM, "u", { nome: "X", unidadeMedida: "litro" }), { statusCode: 400 });
    }
  );
});

// ---------------- Parto ----------------

test("parto soma a leitegada e calcula peso médio pelos nascidos vivos", async () => {
  const p = colecao();
  await comStubs(
    [
      [baiaRepository, repoBaia],
      [loteRepository, repoLote],
      [partoRepository, { create: p.criar }],
      [matrizRepository, { findByFarmAndIdentificacao: async () => null }]
    ],
    async () => {
      const parto = await partoService.registrar(FARM, "u", {
        matrizIdentificacao: "M-102",
        inicio: "2026-12-01T08:00:00Z",
        termino: "2026-12-01T11:30:00Z",
        leitegada: { nascidosVivos: 12, natimortos: 1, mumificados: 1, pesoTotal: 16.8 }
      });
      assert.equal(parto.leitegada.totalNascidos, 14);
      assert.equal(parto.leitegada.pesoMedioNascimento, 1.4);
      assert.equal(parto.duracaoMinutos, 210);
    }
  );
});

test("parto recusa total divergente e término antes do início", async (t) => {
  t.after(stub(matrizRepository, { findByFarmAndIdentificacao: async () => null }));
  const base = { matrizIdentificacao: "M-1", inicio: "2026-12-01T08:00:00Z" };
  await assert.rejects(
    partoService.registrar(FARM, "u", { ...base, leitegada: { nascidosVivos: 10, totalNascidos: 12 } }),
    { statusCode: 400, message: /não confere/ }
  );
  await assert.rejects(
    partoService.registrar(FARM, "u", { ...base, termino: "2026-12-01T07:00:00Z" }),
    { statusCode: 400 }
  );
});

test("histórico da matriz calcula intervalo entre partos e média da leitegada", async () => {
  const h = [
    { _id: "p1", inicio: new Date("2026-01-10"), leitegada: { totalNascidos: 12 } },
    { _id: "p2", inicio: new Date("2026-06-04"), leitegada: { totalNascidos: 14 } }
  ];
  await comStubs([[partoRepository, { historicoMatriz: async () => h }]], async () => {
    const { intervalos, resumo } = await partoService.historicoMatriz(FARM, "M1");
    assert.equal(intervalos[0].intervaloDias, 145);
    assert.equal(resumo.mediaLeitoesPorParto, 13);
  });
});
