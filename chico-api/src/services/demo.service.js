import crypto from "node:crypto";
import jwt from "jsonwebtoken";

import Farm from "../models/Farm.js";
import User from "../models/User.js";
import Lote from "../models/Lote.js";
import LoteMovimentacao from "../models/LoteMovimentacao.js";
import Baia from "../models/Baia.js";
import BaiaOcupacao from "../models/BaiaOcupacao.js";
import Pesagem from "../models/Pesagem.js";
import Vacinacao from "../models/Vacinacao.js";
import Racao from "../models/Racao.js";
import Fornecimento from "../models/Fornecimento.js";
import Parto from "../models/Parto.js";
import Matriz from "../models/Matriz.js";
import Gestacao from "../models/Gestacao.js";

import baiaService from "./baia.service.js";
import loteService from "./lote.service.js";
import pesagemService from "./pesagem.service.js";
import vacinacaoService from "./vacinacao.service.js";
import racaoService from "./racao.service.js";
import fornecimentoService from "./fornecimento.service.js";
import partoService from "./parto.service.js";
import reproducaoService from "./reproducao.service.js";
import AppError from "../utils/appError.utils.js";

const DIA = 86_400_000;
const diasAtras = (n) => new Date(Date.now() - n * DIA);
const COLECOES = [
  LoteMovimentacao, BaiaOcupacao, Pesagem, Vacinacao, Fornecimento, Parto,
  Gestacao, Matriz, Racao, Lote, Baia, User,
];

// Granja de demonstração para quem visita o projeto: entra sem cadastro e
// encontra a granja já em uso. Os dados são recriados a cada N horas para
// que o que um visitante muda não fique para o próximo.
class DemoService {
  _recriando = null;

  get habilitada() {
    return process.env.DEMO_ENABLED === "true";
  }

  get horasParaRecriar() {
    return Number(process.env.DEMO_RESET_HORAS) || 6;
  }

  async entrarComoVisitante() {
    if (!this.habilitada) throw new AppError("Demonstração indisponível", 404);

    let farm = await Farm.findOne({ demo: true });
    const vencida =
      !farm?.demoRecriadaEm ||
      Date.now() - farm.demoRecriadaEm.getTime() > this.horasParaRecriar * 3_600_000;
    if (!farm || vencida) {
      // Uma recriação por vez, mesmo com vários visitantes chegando juntos
      this._recriando ??= this.recriar().finally(() => (this._recriando = null));
      farm = await this._recriando;
    }

    const user = await User.findOne({ farm: farm._id, email: "visitante@chico.demo" });
    const token = jwt.sign(
      { id: user._id, farm: farm._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "2h" },
    );
    const { password, ...semSenha } = user.toObject();
    return { user: semSenha, token };
  }

  async recriar() {
    let farm = await Farm.findOne({ demo: true });
    if (farm) {
      await Promise.all(COLECOES.map((M) => M.deleteMany({ farm: farm._id })));
    } else {
      farm = await Farm.create({ name: "Granja Boa Vista (demonstração)", demo: true });
    }

    const user = await User.create({
      name: "Visitante",
      email: "visitante@chico.demo",
      // Senha aleatória: a entrada é só pelo botão de visitante
      password: crypto.randomBytes(24).toString("hex"),
      role: "manager",
      farm: farm._id,
    });
    await this._popular(farm._id, user._id);

    farm.demoRecriadaEm = new Date();
    farm.owner = user._id;
    await farm.save();
    return farm;
  }

  // Monta a granja pelos próprios services, para os dados respeitarem as
  // mesmas regras que o app usa.
  async _popular(F, U) {
    // Baias: galpão A (maternidade e creche) e B (crescimento e terminação)
    const plano = [
      ["A-01", "Maternidade 1", "maternidade", 12], ["A-02", "Maternidade 2", "maternidade", 12],
      ["A-03", "Maternidade 3", "maternidade", 12], ["A-04", "Creche 1", "creche", 30],
      ["A-05", "Creche 2", "creche", 30], ["A-06", "Creche 3", "creche", 30],
      ["B-01", "Crescimento 1", "crescimento", 25], ["B-02", "Crescimento 2", "crescimento", 25],
      ["B-03", "Terminação 1", "terminacao", 20], ["B-04", "Terminação 2", "terminacao", 20],
      ["B-05", "Terminação 3", "terminacao", 20], ["B-06", "Enfermaria", "enfermaria", 6],
    ];
    const baias = {};
    for (const [codigo, nome, finalidade, capacidadeMaxima] of plano) {
      baias[codigo] = await baiaService.criar(F, U, { codigo, nome, finalidade, capacidadeMaxima });
    }

    // Lotes com histórico
    const lote = (dados) => loteService.criar(F, U, { origem: "compra", ...dados });
    const terminacao = await lote({ codigo: "T-004", nome: "Terminação — leitegada de agosto", fase: "terminacao", quantidadeInicial: 40, pesoMedioInicial: 24, dataEntrada: diasAtras(92) });
    const crescimento = await lote({ codigo: "G-007", nome: "Crescimento — compra Sítio Boa Vista", fase: "crescimento", quantidadeInicial: 42, pesoMedioInicial: 23, dataEntrada: diasAtras(40) });
    const creche = await lote({ codigo: "C-012", nome: "Creche — desmame de novembro", fase: "creche", origem: "nascimento", quantidadeInicial: 58, pesoMedioInicial: 6.5, dataEntrada: diasAtras(12) });
    const maternidade = await lote({ codigo: "M-003", nome: "Maternidade — matrizes do bloco A", fase: "maternidade", origem: "nascimento", quantidadeInicial: 23, pesoMedioInicial: 210, dataEntrada: diasAtras(60) });

    // Mortes por causa (antes do alojamento, para baias e lotes baterem)
    await loteService.registrarMorte(F, U, terminacao._id, { quantidade: 2, causa: "respiratoria", motivo: "Pneumonia" });
    await loteService.registrarMorte(F, U, terminacao._id, { quantidade: 1, causa: "mordedura" });
    await loteService.registrarMorte(F, U, crescimento._id, { quantidade: 2, causa: "diarreia" });
    await loteService.registrarMorte(F, U, creche._id, { quantidade: 1, causa: "refugo" });
    await loteService.registrarMorte(F, U, creche._id, { quantidade: 1, causa: "esmagamento" });

    // Alojamento nas baias
    const alojar = (codigo, l, quantidade) => baiaService.alojarLote(F, U, baias[codigo]._id, { loteId: l._id, quantidade });
    await alojar("B-03", terminacao, 20);
    await alojar("B-04", terminacao, 17);
    await alojar("B-01", crescimento, 22);
    await alojar("B-02", crescimento, 18);
    await alojar("A-04", creche, 28);
    await alojar("A-05", creche, 28);
    await alojar("A-01", maternidade, 11);
    await alojar("A-02", maternidade, 12);
    await baiaService.enviarParaLimpeza(F, U, baias["A-06"]._id, { motivo: "Vazio sanitário" });
    await baiaService.enviarParaManutencao(F, U, baias["B-05"]._id, { motivo: "Bebedouro quebrado" });

    // Pesagens (duas por lote, para o GMD)
    const pesar = (l, fase, dias, animais, total) =>
      pesagemService.registrar(F, U, { tipo: "lote", fase, loteId: l._id, data: diasAtras(dias), quantidadeAnimaisPesados: animais, pesoTotal: total });
    await pesar(terminacao, "terminacao", 14, 37, 3034);
    await pesar(terminacao, "terminacao", 0, 37, 3566.8);
    await pesar(crescimento, "crescimento", 15, 40, 1500);
    await pesar(crescimento, "crescimento", 1, 40, 1928);
    await pesar(creche, "entrada_creche", 12, 56, 364);
    await pesar(creche, "saida_creche", 0, 56, 700);

    // Ração
    const racaoT = await racaoService.cadastrar(F, U, { nome: "Terminação 2", precoReferencia: 2.4 });
    const racaoC = await racaoService.cadastrar(F, U, { nome: "Crescimento 1", precoReferencia: 2.6 });
    const racaoP = await racaoService.cadastrar(F, U, { nome: "Pré-inicial creche", precoReferencia: 4.1 });
    for (const [l, r, kg] of [[terminacao, racaoT, 5200], [terminacao, racaoT, 1534], [crescimento, racaoC, 2100], [creche, racaoP, 420]]) {
      await fornecimentoService.registrar(F, U, { destino: "lote", loteId: l._id, racaoId: r._id, quantidadeFornecida: kg });
    }

    // Vacinas: um reforço atrasado, um a vencer e um lote em carência
    await vacinacaoService.registrar(F, U, { alvo: "lote", tipo: "preventiva", loteId: crescimento._id, viaAplicacao: "intramuscular", vacina: { nome: "Micoplasma" }, data: diasAtras(15), reforco: { necessario: true, intervaloDias: 14 } });
    await vacinacaoService.registrar(F, U, { alvo: "lote", tipo: "preventiva", loteId: creche._id, viaAplicacao: "intramuscular", vacina: { nome: "Circovírus (PCV2)" }, data: diasAtras(12), reforco: { necessario: true, intervaloDias: 14 } });
    await vacinacaoService.registrar(F, U, { alvo: "lote", tipo: "emergencial", loteId: terminacao._id, viaAplicacao: "intramuscular", vacina: { nome: "Amoxicilina" }, data: diasAtras(3), carenciaDias: 10 });

    // Matrizes em fases diferentes do ciclo
    const matriz = (identificacao, categoria = "matriz") => reproducaoService.cadastrarMatriz(F, U, { identificacao, categoria, raca: "Landrace x Large White" });
    const m102 = await matriz("M-102");
    const m087 = await matriz("M-087");
    const m120 = await matriz("M-120");
    const l015 = await matriz("L-015", "leitoa");
    await matriz("M-064");
    const m055 = await matriz("M-055");
    const m031 = await matriz("M-031");

    const cobrir = async (m, dias, confirmar = true) => {
      const g = await reproducaoService.registrarCobertura(F, U, m._id, { data: diasAtras(dias), reprodutorIdentificacao: "R-03" });
      if (confirmar) await reproducaoService.diagnosticar(F, g._id, { resultado: "positivo" });
      return g;
    };
    await cobrir(m102, 111);
    await cobrir(m087, 116);
    await cobrir(m120, 60);
    await cobrir(l015, 24, false);

    // Leitegadas na maternidade (prontas para o desmame) e um parto de ontem
    for (const [m, dias, vivos] of [[m055, 24, 11], [m031, 26, 13]]) {
      await cobrir(m, dias + 114);
      await partoService.registrar(F, U, { matrizId: m._id, loteId: maternidade._id, inicio: diasAtras(dias), leitegada: { nascidosVivos: vivos, natimortos: 1 } });
    }
  }
}

export default new DemoService();
