# 🐷 CHICO — Sistema de Gestão Agrícola e Suinocultura

[![CI](https://github.com/welligton-cabral/chico/actions/workflows/ci.yml/badge.svg)](https://github.com/welligton-cabral/chico/actions/workflows/ci.yml)

**🔗 Demo:** [chico-seven-bice.vercel.app](https://chico-seven-bice.vercel.app) — clique em **Testar demonstração** para entrar numa granja de exemplo sem cadastro (a primeira entrada pode levar até 1 minuto enquanto o servidor acorda).

<p>
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Capacitor-119EFF?style=for-the-badge&logo=capacitor&logoColor=white" alt="Capacitor" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
</p>

---

## 📋 Sobre o Projeto

**CHICO** é uma solução de gestão operacional para granjas de suinocultura, construída para dar controle e rastreabilidade a todo o ciclo produtivo — do alojamento de lotes ao manejo diário de baias, pesagens, vacinações e fornecimento de ração.

O sistema é **multi-tenant por propriedade**: cada granja (`Farm`) é um tenant isolado, e todo usuário pertence a exatamente uma granja. Esse isolamento (`farmId`) é aplicado de ponta a ponta — do middleware de autenticação até a camada de repositórios — garantindo que os dados de uma granja nunca vazem para outra, mesmo compartilhando a mesma base de dados.

Principais frentes de controle:

- **Baias**: cadastro, capacidade, status operacional e ocupação atômica.
- **Lotes**: ciclo de vida completo, movimentações e linhagem (origem/descendência).
- **Manejo sanitário e nutricional**: pesagens, vacinações (com reforços) e fornecimento de ração.
- **Histórico auditável**: cancelamentos e correções preservam o histórico — não há exclusão física de registros de manejo.

---

## 📱 Telas

<p align="center">
  <img src="docs/telas/inicio.png" width="200" alt="Início: reforços de vacina pendentes, plantel por fase e ocupação das baias" />
  <img src="docs/telas/baias.png" width="200" alt="Planta das baias de cada galpão, com corredor e nível de ocupação" />
  <img src="docs/telas/lote.png" width="200" alt="Detalhe do lote com efetivo, peso médio, GMD e histórico de movimentações" />
  <img src="docs/telas/matrizes.png" width="200" alt="Matrizes com a situação reprodutiva: gestante, coberta, vazia e dias para o parto" />
</p>

A identidade visual vem da própria granja: códigos de lote e baia aparecem como **brincos de orelha**, a tela de baias é a **planta do galpão** (duas fileiras e o corredor) e alertas sanitários usam o vermelho de celeiro.

---

## 🏗️ Arquitetura da Solução

O projeto é organizado como um **monorepo** com duas aplicações independentes:

```
Chico/
├── chico-api/     → API REST (Node.js + Express + MongoDB/Mongoose)
├── chico-web/     → Frontend (React + TypeScript + Vite)
└── infra/         → Infraestrutura na AWS em CDK (Lambda + API Gateway)
```

| Pacote        | Responsabilidade                                                                 |
|---------------|-----------------------------------------------------------------------------------|
| `chico-api`   | API REST stateless, autenticação JWT, regras de negócio, persistência em MongoDB |
| `chico-web`   | SPA React consumindo a API via `apiClient`, com PWA e build nativo Android        |
| `infra`       | AWS CDK em TypeScript: Lambda Node 22 (ARM), HTTP API com limite de requisições, segredos no SSM e deploy por OIDC |

### Hospedagem

A API roda na AWS em **Lambda + API Gateway (HTTP API)**, com a infraestrutura descrita em **AWS CDK** e publicada pelo GitHub Actions via OIDC, sem chave de acesso guardada. O mesmo `app.js` serve localmente (`src/index.js`) e no Lambda (`src/lambda.js`). Decisões, custos (US$ 0 no uso da demo) e passo a passo em [`infra/README.md`](infra/README.md).

### Camadas da API

```
routes → controllers → services → repositories → models (Mongoose)
```

- **Routes** declaram autenticação e papéis (`authMiddleware` + `requireRole`).
- **Services** concentram as regras de negócio e lançam `AppError` com o status HTTP correto.
- **Repositories** são a única camada que fala com o banco, e todo método é escopado por `farmId`.
- `app.js` monta o Express (testável sem banco); `index.js` só conecta ao MongoDB e sobe o servidor.

### Abordagem Híbrida / Cross-Platform

O `chico-web` foi desenhado para rodar em **três frentes a partir de uma única base de código**:

1. **Web App** tradicional (navegador desktop/mobile).
2. **PWA (Progressive Web App)** — instalável, com service worker e cache offline via `vite-plugin-pwa`.
3. **App Nativo Android** — empacotado com **Capacitor**, reaproveitando o mesmo bundle web (`webDir: "dist"`) dentro de um WebView nativo, com acesso a APIs de dispositivo quando necessário.

Essa estratégia elimina a duplicação de lógica entre plataformas: uma única alteração de UI ou regra de negócio no frontend se reflete automaticamente na versão web, na PWA instalada e no APK Android.

---

## ⚙️ Recursos & Funcionalidades Principais

### 🔐 Autenticação e RBAC
- Login/signup com senha hasheada (bcrypt, custo 12) e tokens **JWT** (`jsonwebtoken`).
- Invalidação automática de tokens emitidos antes de uma troca de senha (`passwordChangedAt`).
- Fluxo de **recuperação de senha** por e-mail com token hasheado (SHA-256) e expiração de 30 minutos.
- **RBAC (Role-Based Access Control)** com três papéis — `owner`, `manager`, `worker` — aplicado via middleware `requireRole` em cada rota sensível.
- Isolamento **multi-tenant** por `farmId`, injetado no `req` a partir do token e usado para escopar 100% das consultas ao banco.

### 🏠 Gestão de Baias e Ocupação Atômica
- Cadastro, atualização e transições de status (limpeza, manutenção, interdição, liberação, desativação).
- Alojamento e encerramento de ocupação com **operações atômicas** (`findOneAndUpdate` com condições de capacidade embutidas na própria query), evitando condições de corrida ao ocupar/liberar vagas.

### 📦 Controle de Lotes e Movimentações
- Criação, atualização, finalização e cancelamento de lotes (soft delete — sem exclusão física).
- **Livro-razão de efetivo**: toda mudança de quantidade (morte, venda, abate, entrada, ajuste, transferência) é um lançamento com delta e saldo resultante, aplicado de forma atômica e sem permitir efetivo negativo.
- Transferência entre lotes da mesma granja com estorno automático se o destino falhar.
- Rastreamento de linhagem (lotes de origem/descendentes).
- **Detalhe do lote** no app: efetivo, peso médio, GMD, mortalidade, conversão alimentar e histórico de movimentações com o saldo após cada lançamento.
- **Causa de morte padronizada** (respiratória, diarreia, esmagamento, refugo…) para acompanhar a mortalidade por causa no lote e na granja.
- **Reprodução**: cadastro de matrizes pelo brinco, cobertura (inseminação ou monta), diagnóstico de gestação, previsão de parto em 114 dias e partos previstos da semana no início. O parto de uma matriz cadastrada encerra a gestação dela.
- **Desmame**: as leitegadas escolhidas viram um lote de creche, com idade média, peso e mortalidade na maternidade.
- **Detalhe da baia**: lotes alojados, alojar e retirar (com vazio sanitário), manutenção, interdição e estadias anteriores.
- **Carência de medicamentos**: com a carência informada na aplicação, venda e abate do lote ficam bloqueados até a data de liberação.

### 🩺 Registro de Manejo (Pesagens, Vacinas e Ração)
- **Pesagens**: registro individual/por lote, histórico por animal e por lote.
- **Vacinações**: registro, aplicação de reforços e alertas de reforços pendentes.
- **Fornecimento de ração**: registro de consumo com resumos por lote, baia e animal.
- Cancelamento e correção preservam o histórico original — nenhuma edição destrutiva.

---

## 🚀 Como Executar Localmente

### Pré-requisitos

- **Node.js 18+** (recomendado 20 LTS ou superior)
- **MongoDB** (instância local ou cluster no MongoDB Atlas)
- **npm** (vem com o Node.js)

---

### 1. Rodando a `chico-api`

```bash
# 1. Acesse a pasta da API
cd chico-api

# 2. Instale as dependências
npm install

# 3. Crie o arquivo de variáveis de ambiente a partir do exemplo
cp .env.example .env
```

Edite o `.env` com suas credenciais reais:

```dotenv
PORT=3000

MONGO_URI=mongodb+srv://usuario:senha@cluster.mongodb.net/chico?retryWrites=true&w=majority

JWT_SECRET=troque-este-valor-por-um-segredo-forte-e-aleatorio
JWT_EXPIRES_IN=7d

SMTP_HOST=smtp.seuprovedor.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=usuario
SMTP_PASS=senha
MAIL_FROM="Chico <no-reply@chico.com>"

APP_RESET_URL=https://app.chico.com/reset-password

# Opcional — restringe o CORS a domínios específicos (separados por vírgula).
# Se omitido, o CORS libera todas as origens ("*").
CORS_ORIGINS=http://localhost:5173
```

```bash
# 4. Inicie o servidor em modo desenvolvimento (hot-reload via nodemon)
npm run dev

# ou, em modo produção
npm start
```

A API sobe por padrão em `http://localhost:3000`.

---

### 2. Rodando a `chico-web`

```bash
# 1. Acesse a pasta do frontend (a partir da raiz do monorepo)
cd chico-web

# 2. Instale as dependências
npm install

# 3. Crie o arquivo de variáveis de ambiente a partir do exemplo
cp .env.example .env
```

Edite o `.env` apontando para a API local (ou de produção):

```dotenv
# URL base da API do CHICO (sem barra no final)
VITE_API_URL=http://localhost:3000
```

```bash
# 4. Inicie o servidor de desenvolvimento
npm run dev
```

O app sobe por padrão em `http://localhost:5173`.

---

## 🧪 Granja de demonstração

Com `DEMO_ENABLED=true`, a rota `POST /auth/demo` entra numa granja de exemplo com 12 baias, lotes com histórico, pesagens, ração, vacinas (com reforço atrasado e lote em carência) e matrizes em fases diferentes do ciclo. Os dados são montados pelos próprios services, então seguem as mesmas regras do app, e são recriados a cada `DEMO_RESET_HORAS` horas. Para recriar na hora: `npm run demo:recriar`.

---

## ✅ Testes e CI

A API tem testes automatizados com o test runner nativo do Node (`node:test`) e `supertest`. Os repositórios são substituídos por versões em memória, então os testes rodam **sem MongoDB**:

```bash
cd chico-api
npm test
```

O que está coberto:

- **App**: healthcheck (`GET /health`), 404 em JSON, JSON malformado e rotas protegidas sem token.
- **Autenticação**: token ausente ou inválido, usuário inativo, token anterior à troca de senha, isolamento por `farmId` e erro interno sem vazar detalhes.
- **RBAC**: `requireRole` com 401 e 403.
- **Regras de lote**: validações de criação, código sequencial por fase, código duplicado, lote de origem de outra granja, movimentações (efetivo negativo, lote finalizado, outra granja) e transferência com estorno.
- **Baias**: capacidade no alojamento, política pós-saída, limpeza/manutenção/interdição e edição com ocupação.
- **Manejo**: pesagem e GMD, vacinação com agendamento e reforço único, ração com consumo efetivo e custo, parto com leitegada e intervalo entre partos.
- **Cadastro e login**: granja + dono, rollback se o usuário falhar, mensagens que não revelam se o e-mail existe.
- **Lambda**: leitura paginada dos segredos no SSM sem sobrescrever o ambiente local e resposta a um evento real do API Gateway.
- **Infraestrutura** (`infra/`): runtime e arquitetura da função, permissão restrita ao prefixo do SSM, limite de requisições no Gateway e papel de deploy preso à branch `main`.

O GitHub Actions roda os testes da API, o typecheck + build do frontend e os testes + `cdk synth` da infraestrutura a cada push e pull request. O workflow **Deploy AWS** publica a API a cada push na `main`.

Há também um teste **ponta a ponta com MongoDB de verdade** (`test/integracao.test.js`): cadastro e login, baia e lote, alojamento com limite de capacidade, livro-razão de movimentações, pesagem atualizando o peso do lote, reforço de vacina, ração e o isolamento entre duas granjas. Ele roda no workflow **Integração (MongoDB)** e, localmente, com:

```bash
MONGO_URI_TEST=mongodb://localhost:27017 npm test
```

---

## 📱 Build, PWA e Android

### Build estático (Web / PWA)

```bash
cd chico-web

# Verificação de tipos + build de produção (gera a pasta dist/)
npm run build

# Pré-visualizar o build de produção localmente
npm run preview
```

O build já inclui o **service worker** e o **manifest** da PWA (gerados via `vite-plugin-pwa`), tornando o app instalável diretamente do navegador.

> ⚠️ Garanta que `VITE_API_URL` esteja definida no ambiente de build (CI/hospedagem) **antes** de rodar `npm run build` — o valor é embutido estaticamente no bundle nesse momento.

### Sincronização e build Android (Capacitor)

```bash
cd chico-web

# 1. (Apenas na primeira vez) adiciona a plataforma Android ao projeto
npm run android:add

# 2. Builda o frontend e sincroniza os assets web com o projeto nativo
npm run android:sync

# 3. Abre o projeto no Android Studio para rodar/depurar no emulador ou dispositivo
npx cap open android

# Alternativa: gera o APK debug diretamente via linha de comando
npm run android:apk
```

O app nativo usa o **appId** `br.com.pwell.chico` (configurado em `capacitor.config.ts`) e carrega o mesmo bundle web (`webDir: "dist"`) dentro do WebView Android com esquema `https`.

---

<p align="center">Desenvolvido para simplificar a gestão de granjas de suinocultura. 🐖</p>
