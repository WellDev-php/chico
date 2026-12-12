// Entrada da API no AWS Lambda (atrás de um HTTP API do API Gateway).
//
// O mesmo app Express de src/app.js roda aqui, embrulhado pelo serverless-http.
// Diferenças em relação ao servidor tradicional (src/index.js):
//   - segredos (MONGO_URI, JWT_SECRET...) vêm do SSM Parameter Store na primeira
//     invocação, em vez de ficarem em variáveis de ambiente da função;
//   - a conexão com o MongoDB é aberta uma vez e reaproveitada entre invocações
//     enquanto o container do Lambda estiver quente.
import serverless from "serverless-http";
import mongoose from "mongoose";
import { SSMClient, GetParametersByPathCommand } from "@aws-sdk/client-ssm";

let handlerPronto;

/**
 * Lê todos os parâmetros sob `prefixo` (ex.: /chico/prod) e os coloca em
 * process.env com o nome final do caminho (/chico/prod/MONGO_URI -> MONGO_URI).
 * Variáveis já definidas no ambiente têm prioridade (útil em testes e dev).
 */
export async function carregarParametros(prefixo, ssm = new SSMClient({})) {
  if (!prefixo) return 0;
  let carregados = 0;
  let NextToken;
  do {
    const resposta = await ssm.send(
      new GetParametersByPathCommand({
        Path: prefixo,
        WithDecryption: true,
        Recursive: false,
        NextToken,
      }),
    );
    for (const { Name, Value } of resposta.Parameters ?? []) {
      const chave = Name.slice(Name.lastIndexOf("/") + 1);
      if (process.env[chave] === undefined) {
        process.env[chave] = Value;
        carregados += 1;
      }
    }
    NextToken = resposta.NextToken;
  } while (NextToken);
  return carregados;
}

async function conectarBanco() {
  if (mongoose.connection.readyState === 1) return;
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI não definido (confira os parâmetros no SSM).");
  }
  await mongoose.connect(process.env.MONGO_URI, {
    // Poucas conexões por container: cada Lambda atende uma requisição por vez.
    maxPoolSize: 2,
    serverSelectionTimeoutMS: 5000,
  });
}

async function montarHandler() {
  await carregarParametros(process.env.SSM_PREFIX);
  // app.js lê CORS_ORIGINS ao ser carregado, então só importa depois do SSM.
  const { default: app } = await import("./app.js");
  // Atrás do API Gateway o IP do cliente chega em X-Forwarded-For;
  // sem isso o rate limit trataria todo mundo como o mesmo IP.
  app.set("trust proxy", 1);
  return serverless(app);
}

export const handler = async (event, context) => {
  // Não segura a invocação esperando o pool do Mongo esvaziar.
  context.callbackWaitsForEmptyEventLoop = false;
  handlerPronto ??= montarHandler().catch((erro) => {
    handlerPronto = undefined; // tenta de novo na próxima invocação
    throw erro;
  });
  const app = await handlerPronto;
  await conectarBanco();
  return app(event, context);
};
