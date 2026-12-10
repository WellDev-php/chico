// Teste ponta a ponta com MongoDB de verdade. Roda só quando MONGO_URI_TEST
// estiver definida (no CI, um container do MongoDB; na máquina, um Mongo local):
//   MONGO_URI_TEST=mongodb://localhost:27017 npm test
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import request from "supertest";

import app from "../src/app.js";

const URI = process.env.MONGO_URI_TEST;

describe("fluxo completo da granja (MongoDB)", { skip: !URI && "defina MONGO_URI_TEST" }, () => {
  let token;
  let outroToken;
  const ids = {};
  const api = (metodo, rota, t = token) =>
    request(app)[metodo](rota).set("Authorization", `Bearer ${t}`);

  before(async () => {
    process.env.JWT_SECRET = "segredo-de-integracao";
    await mongoose.connect(URI, { dbName: `chico_teste_${Date.now()}` });
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  test("cadastro e login", async () => {
    const cadastro = await request(app).post("/auth/signup").send({
      name: "Ana Souza",
      email: "ana@boavista.com",
      password: "senha-forte-1",
      farmName: "Sítio Boa Vista"
    });
    assert.equal(cadastro.status, 201, JSON.stringify(cadastro.body));
    assert.equal(cadastro.body.data.user.password, undefined);

    const login = await request(app)
      .post("/auth/login")
      .send({ email: "ana@boavista.com", password: "senha-forte-1" });
    assert.equal(login.status, 200, JSON.stringify(login.body));
    token = login.body.data.token;

    const me = await api("get", "/auth/me");
    assert.equal(me.body.data.role, "owner");

    const outra = await request(app).post("/auth/signup").send({
      name: "Bruno Lima",
      email: "bruno@outra.com",
      password: "senha-forte-2",
      farmName: "Granja Vizinha"
    });
    outroToken = outra.body.data.token;
  });

  test("baia, lote e alojamento", async () => {
    const baia = await api("post", "/baias").send({
      codigo: "A-01",
      nome: "Terminação 1",
      finalidade: "terminacao",
      capacidadeMaxima: 20
    });
    assert.equal(baia.status, 201, JSON.stringify(baia.body));
    ids.baia = baia.body.data._id;

    const loteA = await api("post", "/lotes").send({
      nome: "Terminação galpão A",
      fase: "terminacao",
      origem: "compra",
      quantidadeInicial: 18
    });
    assert.equal(loteA.status, 201, JSON.stringify(loteA.body));
    assert.equal(loteA.body.data.codigo, "T-001");
    ids.loteA = loteA.body.data._id;

    const loteB = await api("post", "/lotes").send({
      nome: "Terminação galpão B",
      fase: "terminacao",
      origem: "compra",
      quantidadeInicial: 10
    });
    assert.equal(loteB.body.data.codigo, "T-002");
    ids.loteB = loteB.body.data._id;

    const alojou = await api("post", `/baias/${ids.baia}/ocupacoes`).send({
      loteId: ids.loteA,
      quantidade: 18
    });
    assert.equal(alojou.status, 201, JSON.stringify(alojou.body));

    const excedeu = await api("post", `/baias/${ids.baia}/ocupacoes`).send({
      loteId: ids.loteB,
      quantidade: 3
    });
    assert.equal(excedeu.status, 409);
  });

  test("movimentações de efetivo e livro-razão", async () => {
    const morte = await api("post", `/lotes/${ids.loteA}/movimentacoes/morte`).send({
      quantidade: 1,
      causa: "respiratoria",
      motivo: "Pneumonia"
    });
    assert.equal(morte.status, 200, JSON.stringify(morte.body));

    const transf = await api("post", `/lotes/${ids.loteA}/movimentacoes/transferencia`).send({
      loteDestinoId: ids.loteB,
      quantidade: 2
    });
    assert.ok([200, 201].includes(transf.status), JSON.stringify(transf.body));

    const negativo = await api("post", `/lotes/${ids.loteA}/movimentacoes/venda`).send({ quantidade: 100 });
    assert.equal(negativo.status, 400);

    const a = await api("get", `/lotes/${ids.loteA}`);
    const b = await api("get", `/lotes/${ids.loteB}`);
    assert.equal(a.body.data.quantidadeAtual, 15);
    assert.equal(b.body.data.quantidadeAtual, 12);

    const razao = await api("get", `/lotes/${ids.loteA}/movimentacoes`);
    assert.deepEqual(
      razao.body.data.map((m) => [m.tipo, m.quantidadeResultante]),
      [
        ["entrada_inicial", 18],
        ["morte", 17],
        ["transferencia_saida", 15]
      ]
    );
  });

  test("pesagem atualiza o peso médio do lote", async () => {
    const pesagem = await api("post", "/pesagens").send({
      tipo: "lote",
      fase: "terminacao",
      loteId: ids.loteA,
      quantidadeAnimaisPesados: 15,
      pesoTotal: 1446
    });
    assert.equal(pesagem.status, 201, JSON.stringify(pesagem.body));
    assert.equal(pesagem.body.data.pesoMedio, 96.4);

    const lote = await api("get", `/lotes/${ids.loteA}`);
    assert.equal(lote.body.data.pesoMedioAtual, 96.4);
  });

  test("vacina com reforço aparece nos pendentes", async () => {
    const vacina = await api("post", "/vacinas").send({
      alvo: "lote",
      tipo: "preventiva",
      loteId: ids.loteA,
      viaAplicacao: "intramuscular",
      vacina: { nome: "Circovírus (PCV2)" },
      reforco: { necessario: true, intervaloDias: 21 },
      carenciaDias: 10
    });
    assert.equal(vacina.status, 201, JSON.stringify(vacina.body));

    const venda = await api("post", `/lotes/${ids.loteA}/movimentacoes/venda`).send({ quantidade: 1 });
    assert.equal(venda.status, 409);
    assert.match(venda.body.message, /carência/);

    const pendentes = await api("get", "/vacinas/reforcos-pendentes");
    assert.equal(pendentes.body.data.length, 1);
    assert.equal(pendentes.body.data[0].lote.codigo, "T-001");
  });

  test("ração e fornecimento", async () => {
    const racao = await api("post", "/racoes").send({ nome: "Terminação 2", precoReferencia: 2.5 });
    assert.equal(racao.status, 201, JSON.stringify(racao.body));
    const forn = await api("post", "/fornecimentos").send({
      destino: "lote",
      loteId: ids.loteA,
      racaoId: racao.body.data._id,
      quantidadeFornecida: 120
    });
    assert.equal(forn.status, 201, JSON.stringify(forn.body));
    assert.equal(forn.body.data.custoEstimado, 300);
  });

  test("indicadores do lote e da granja", async () => {
    const ind = await api("get", `/lotes/${ids.loteA}/indicadores`);
    assert.equal(ind.status, 200, JSON.stringify(ind.body));
    assert.equal(ind.body.data.mortes, 1);
    assert.deepEqual(ind.body.data.mortesPorCausa, { respiratoria: 1 });
    assert.equal(ind.body.data.racaoFornecidaKg, 120);
    assert.ok(ind.body.data.carencia);

    const granja = await api("get", "/lotes/indicadores/mortalidade?dias=30");
    assert.equal(granja.status, 200, JSON.stringify(granja.body));
    assert.equal(granja.body.data.mortes, 1);
    assert.equal(granja.body.data.porCausa[0].causa, "respiratoria");
  });

  test("reprodução: matriz, cobertura, diagnóstico, parto e desmame", async () => {
    const matriz = await api("post", "/reproducao/matrizes").send({ identificacao: "m-102" });
    assert.equal(matriz.status, 201, JSON.stringify(matriz.body));
    ids.matriz = matriz.body.data._id;

    const coberta = await api("post", `/reproducao/matrizes/${ids.matriz}/coberturas`).send({
      data: new Date(Date.now() - 115 * 86_400_000).toISOString()
    });
    assert.equal(coberta.status, 201, JSON.stringify(coberta.body));
    const diag = await api("patch", `/reproducao/gestacoes/${coberta.body.data._id}/diagnostico`).send({
      resultado: "positivo"
    });
    assert.equal(diag.body.data.status, "confirmada");

    const previstos = await api("get", "/reproducao/partos-previstos?dias=7");
    assert.equal(previstos.body.data.length, 1);

    const parto = await api("post", "/partos").send({
      matrizIdentificacao: "M-102",
      inicio: new Date(Date.now() - 24 * 86_400_000).toISOString(),
      leitegada: { nascidosVivos: 12, natimortos: 1 }
    });
    assert.equal(parto.status, 201, JSON.stringify(parto.body));
    assert.equal(parto.body.data.matriz, ids.matriz);

    const detalhe = await api("get", `/reproducao/matrizes/${ids.matriz}`);
    assert.equal(detalhe.body.data.matriz.categoria, "matriz");
    assert.equal(detalhe.body.data.gestacoes[0].status, "parida");

    const desmame = await api("post", "/reproducao/desmames").send({
      partoIds: [parto.body.data._id],
      quantidade: 11,
      pesoMedio: 6.5
    });
    assert.equal(desmame.status, 201, JSON.stringify(desmame.body));
    assert.equal(desmame.body.data.fase, "creche");
    assert.equal(desmame.body.data.quantidadeAtual, 11);
    assert.equal(desmame.body.data.desmame.mortalidadeMaternidadePct, 8.3);
  });

  test("granja de demonstração: visitante entra e encontra a granja em uso", async () => {
    process.env.DEMO_ENABLED = "true";
    const entrada = await request(app).post("/auth/demo");
    assert.equal(entrada.status, 200, JSON.stringify(entrada.body));
    const visitante = entrada.body.data.token;
    assert.equal(entrada.body.data.user.role, "manager");
    assert.equal(entrada.body.data.user.password, undefined);

    const [baias, lotes, matrizes, reforcos, mortalidade, previstos] = await Promise.all([
      api("get", "/baias", visitante),
      api("get", "/lotes", visitante),
      api("get", "/reproducao/matrizes", visitante),
      api("get", "/vacinas/reforcos-pendentes", visitante),
      api("get", "/lotes/indicadores/mortalidade?dias=30", visitante),
      api("get", "/reproducao/partos-previstos?dias=7", visitante)
    ]);
    assert.equal(baias.body.data.length, 12);
    assert.equal(lotes.body.data.length, 4);
    assert.equal(matrizes.body.data.length, 7);
    assert.equal(reforcos.body.data.length, 2);
    assert.equal(mortalidade.body.data.mortes, 7);
    assert.equal(previstos.body.data.length, 2);

    const terminacao = lotes.body.data.find((l) => l.codigo === "T-004");
    assert.equal(terminacao.quantidadeAtual, 37);
    const ind = await api("get", `/lotes/${terminacao._id}/indicadores`, visitante);
    assert.ok(ind.body.data.carencia, "lote em carência de amoxicilina");
    assert.ok(ind.body.data.conversaoAlimentar > 0);

    // A segunda entrada reaproveita a mesma granja (sem recriar)
    const segunda = await request(app).post("/auth/demo");
    assert.equal(segunda.body.data.user.farm, entrada.body.data.user.farm);

    // E a granja demo não aparece para outros usuários
    const minhas = await api("get", "/lotes");
    assert.ok(minhas.body.data.every((l) => l.codigo !== "G-007"));
  });

  test("outra granja não enxerga nem altera os dados", async () => {
    const lista = await api("get", "/lotes", outroToken);
    assert.equal(lista.status, 200);
    assert.equal(lista.body.data.length, 0);

    const lote = await api("get", `/lotes/${ids.loteA}`, outroToken);
    assert.equal(lote.status, 404);

    const morte = await api("post", `/lotes/${ids.loteA}/movimentacoes/morte`, outroToken).send({
      quantidade: 1,
      motivo: "tentativa"
    });
    assert.equal(morte.status, 404);
  });
});
