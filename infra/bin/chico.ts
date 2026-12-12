#!/usr/bin/env node
import { App, Tags } from "aws-cdk-lib";
import { ChicoApiStack } from "../lib/chico-api-stack";
import { GithubDeployStack } from "../lib/github-deploy-stack";

const app = new App();

const env = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  // São Paulo por padrão: menor latência para quem usa o app no Brasil.
  region: process.env.CDK_DEFAULT_REGION ?? "sa-east-1",
};

new ChicoApiStack(app, "ChicoApi", {
  env,
  description: "CHICO: API em Lambda + API Gateway (HTTP API)",
  ssmPrefix: app.node.tryGetContext("ssmPrefix") ?? "/chico/prod",
});

new GithubDeployStack(app, "ChicoGithubDeploy", {
  env,
  description: "CHICO: papel OIDC para deploy pelo GitHub Actions",
  repositorio: app.node.tryGetContext("repositorio") ?? "welligton-cabral/chico",
});

Tags.of(app).add("projeto", "chico");
