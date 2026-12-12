import { test } from "node:test";
import assert from "node:assert/strict";
import { App } from "aws-cdk-lib";
import { Match, Template } from "aws-cdk-lib/assertions";
import { ChicoApiStack } from "../lib/chico-api-stack";
import { GithubDeployStack } from "../lib/github-deploy-stack";

const env = { account: "123456789012", region: "sa-east-1" };

function templateDaApi() {
  const app = new App({ context: { "aws:cdk:bundling-stacks": [] } });
  const stack = new ChicoApiStack(app, "ChicoApi", { env, ssmPrefix: "/chico/prod" });
  return Template.fromStack(stack);
}

test("Lambda em Node 22 ARM, apontando para o prefixo do SSM", () => {
  templateDaApi().hasResourceProperties("AWS::Lambda::Function", {
    Runtime: "nodejs22.x",
    Architectures: ["arm64"],
    Handler: "index.handler",
    Environment: { Variables: Match.objectLike({ SSM_PREFIX: "/chico/prod" }) },
  });
});

test("a função só lê os parâmetros do próprio prefixo", () => {
  const template = templateDaApi();
  const politicas = template.findResources("AWS::IAM::Policy");
  const statements = Object.values(politicas).flatMap(
    (p: any) => p.Properties.PolicyDocument.Statement,
  );
  const ssm = statements.find((s: any) => s.Action === "ssm:GetParametersByPath");
  assert.ok(ssm, "permissão de leitura do SSM ausente");
  assert.match(JSON.stringify(ssm.Resource), /parameter\/chico\/prod"/);
  assert.equal(
    statements.some((s: any) => s.Resource === "*" && String(s.Action).startsWith("ssm:")),
    false,
  );
});

test("HTTP API com limite de requisições no estágio padrão", () => {
  const template = templateDaApi();
  template.resourceCountIs("AWS::ApiGatewayV2::Api", 1);
  template.hasResourceProperties("AWS::ApiGatewayV2::Stage", {
    StageName: "$default",
    AutoDeploy: true,
    DefaultRouteSettings: { ThrottlingRateLimit: 20, ThrottlingBurstLimit: 40 },
  });
});

test("logs da função expiram em duas semanas", () => {
  templateDaApi().hasResourceProperties("AWS::Logs::LogGroup", { RetentionInDays: 14 });
});

test("papel de deploy só aceita a branch main deste repositório", () => {
  const app = new App({ context: { "aws:cdk:bundling-stacks": [] } });
  const stack = new GithubDeployStack(app, "Deploy", {
    env,
    repositorio: "welligton-cabral/chico",
  });
  Template.fromStack(stack).hasResourceProperties("AWS::IAM::Role", {
    AssumeRolePolicyDocument: {
      Statement: [
        Match.objectLike({
          Condition: {
            StringEquals: {
              "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
              "token.actions.githubusercontent.com:sub":
                "repo:welligton-cabral/chico:ref:refs/heads/main",
            },
          },
        }),
      ],
    },
  });
});
