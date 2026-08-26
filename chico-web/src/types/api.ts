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
export type StatusBaia =
  | "disponivel"
  | "ocupada"
  | "em_limpeza"
  | "em_manutencao"
  | "interditada";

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
  | "creche"
  | "crescimento"
  | "terminacao"
  | "reposicao"
  | "gestacao"
  | "maternidade"
  | "reproducao";

export type StatusLote = "ativo" | "finalizado" | "cancelado";

export interface Lote {
  _id: string;
  codigo: string;
  nome: string;
  descricao?: string;
  fase: FaseProdutiva;
  status: StatusLote;
  quantidadeAtual?: number;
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
export interface NovaPesagemInput {
  lote?: string;
  animal?: string;
  peso: number;
  data?: string;
  observacoes?: string;
}
