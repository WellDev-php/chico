// Tipos espelhando os models/respostas da chico-api.
// Envelope padrão da API: { success: boolean, data?: T, message?: string }

export type Role = "owner" | "manager" | "worker";

export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  farm: string;
  isActive?: boolean;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// ---- Baia ----
export type StatusBaia = "disponivel" | "ocupada" | "em_limpeza" | "em_manutencao" | "interditada";

export type FinalidadeBaia =
  | "maternidade"
  | "creche"
  | "crescimento"
  | "terminacao"
  | "gestacao"
  | "reproducao"
  | "quarentena"
  | "enfermaria"
  | "reposicao";

export interface Baia {
  _id: string;
  codigo: string;
  finalidade: FinalidadeBaia;
  capacidadeMaxima: number;
  quantidadeAtual: number;
  status: StatusBaia;
  motivoStatus: string | null;
  ativa: boolean;
  observacoes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NovaBaiaInput {
  codigo?: string;
  nome: string;
  descricao?: string;
  setor?: string;
  finalidade: FinalidadeBaia;
  capacidadeMaxima: number;
  areaM2?: number;
  estrutura?: string;
  observacoes?: string;
}

// ---- Lote ----
export type FaseProdutiva =
  "creche" | "crescimento" | "terminacao" | "reposicao" | "gestacao" | "maternidade" | "reproducao";

export type StatusLote = "ativo" | "finalizado" | "cancelado";

export interface Lote {
  _id: string;
  codigo: string;
  nome: string;
  descricao?: string;
  fase: FaseProdutiva;
  status: StatusLote;
  quantidadeAtual?: number;
  quantidadeInicial?: number;
  pesoMedioAtual?: number;
  origem?: OrigemAnimal;
  dataEntrada?: string;
  createdAt: string;
  updatedAt: string;
}

export type OrigemAnimal = "nascimento" | "compra" | "transferencia" | "outro";

export interface NovoLoteInput {
  codigo?: string;
  nome: string;
  descricao?: string;
  fase: FaseProdutiva;
  origem: OrigemAnimal;
  quantidadeInicial: number;
  pesoMedioInicial?: number;
  dataEntrada?: string;
  observacoes?: string;
}

// ---- Vacinação / reforços ----
export interface Vacinacao {
  _id: string;
  data: string;
  alvo: string;
  tipo: string;
  lote: Pick<Lote, "_id" | "codigo" | "nome"> | string | null;
  animalIdentificacao: string | null;
  quantidadeAnimais: number;
  vacina: {
    nome: string;
    fabricante: string | null;
    loteVacina: string | null;
    validade: string | null;
  };
  reforco: {
    necessario: boolean;
    intervaloDias: number | null;
    dataPrevista: string | null;
    situacao: string;
  };
}

// ---- Pesagem ----
export type FasePesagem =
  | "entrada_creche"
  | "saida_creche"
  | "crescimento"
  | "terminacao"
  | "pre_abate"
  | "matrizes"
  | "reprodutores"
  | "gestacao"
  | "lactacao";

export interface Pesagem {
  _id: string;
  data: string;
  tipo: "lote" | "individual";
  fase: FasePesagem;
  lote: string | null;
  animalIdentificacao: string | null;
  quantidadeAnimaisPesados: number;
  pesoTotal: number;
  pesoMedio: number;
  status: "ativa" | "cancelada" | "corrigida";
}

// Pesagem do lote: total da balança + quantos animais subiram nela.
export interface NovaPesagemInput {
  tipo: "lote";
  fase: FasePesagem;
  loteId: string;
  quantidadeAnimaisPesados: number;
  pesoTotal: number;
  data?: string;
  observacoes?: string;
}

// ---- Vacinação (registro) ----
export type ViaAplicacao = "intramuscular" | "subcutanea" | "oral" | "intranasal" | "outra";

export interface NovaVacinacaoInput {
  alvo: "lote";
  tipo: "preventiva";
  loteId: string;
  viaAplicacao: ViaAplicacao;
  vacina: { nome: string };
  reforco?: { necessario: boolean; intervaloDias?: number };
  carenciaDias?: number;
}

// ---- Ração e fornecimento ----
export interface Racao {
  _id: string;
  codigo: string;
  nome: string;
  unidadeMedida: "kg" | "g" | "ton" | "saco";
  ativa: boolean;
}

export interface Fornecimento {
  _id: string;
  data: string;
  racao: Pick<Racao, "_id" | "nome" | "codigo"> | string;
  quantidadeFornecida: number;
  unidadeMedida: string;
  destino: "lote" | "baia" | "animal";
  lote: string | null;
  status: "ativa" | "cancelada" | "corrigida";
}

export interface NovoFornecimentoInput {
  destino: "lote";
  loteId: string;
  racaoId: string;
  quantidadeFornecida: number;
}

// ---- Parto ----
export interface Parto {
  _id: string;
  inicio: string;
  matrizIdentificacao: string | null;
  lote: string | null;
  leitegada: { nascidosVivos: number; natimortos: number; totalNascidos: number };
  status: "ativa" | "cancelada" | "corrigida";
}

export interface NovoPartoInput {
  matrizIdentificacao: string;
  loteId?: string;
  inicio: string;
  leitegada: { nascidosVivos: number; natimortos: number; mumificados: number };
}

// ---- Movimentação de lote ----
export type TipoMovimentacao =
  | "entrada_inicial"
  | "entrada"
  | "saida"
  | "morte"
  | "venda"
  | "abate"
  | "ajuste"
  | "transferencia_entrada"
  | "transferencia_saida";

export interface Movimentacao {
  _id: string;
  tipo: TipoMovimentacao;
  quantidade: number;
  quantidadeResultante: number;
  motivo: string;
  causaMorte?: import("@/shared/lib/rotulos").CausaMorte | null;
  data: string;
  createdAt: string;
}

export interface IndicadoresLote {
  diasDeAlojamento: number;
  animaisAlojados: number;
  mortes: number;
  mortalidadePct: number | null;
  mortesPorCausa: Partial<Record<import("@/shared/lib/rotulos").CausaMorte, number>>;
  gmdKg: number | null;
  racaoFornecidaKg: number;
  ganhoDePesoKg: number | null;
  conversaoAlimentar: number | null;
  carencia: { ate: string; produto: string | null } | null;
}

export interface MortalidadeGranja {
  dias: number;
  mortes: number;
  mortalidadePct: number | null;
  porCausa: { causa: import("@/shared/lib/rotulos").CausaMorte; quantidade: number }[];
}
