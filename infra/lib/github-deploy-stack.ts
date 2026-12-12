import { CfnOutput, Duration, Stack, type StackProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import * as iam from "aws-cdk-lib/aws-iam";

export interface GithubDeployStackProps extends StackProps {
  /** Dono e nome do repositório, ex.: welligton-cabral/chico */
  repositorio: string;
  /** Branch que pode fazer deploy. */
  branch?: string;
}

/**
 * Papel que o GitHub Actions assume via OIDC para rodar `cdk deploy`.
 * Sem chave de acesso guardada no GitHub: o token é emitido por execução
 * e só vale para a branch indicada deste repositório.
 *
 * Implantado uma única vez, à mão (veja infra/README.md).
 */
export class GithubDeployStack extends Stack {
  constructor(scope: Construct, id: string, props: GithubDeployStackProps) {
    super(scope, id, props);

    const branch = props.branch ?? "main";

    const provider = new iam.OpenIdConnectProvider(this, "GithubOidc", {
      url: "https://token.actions.githubusercontent.com",
      clientIds: ["sts.amazonaws.com"],
    });

    const role = new iam.Role(this, "DeployRole", {
      roleName: "chico-github-deploy",
      description: `Deploy do CHICO pelo GitHub Actions (${props.repositorio}@${branch})`,
      maxSessionDuration: Duration.hours(1),
      assumedBy: new iam.WebIdentityPrincipal(provider.openIdConnectProviderArn, {
        StringEquals: {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": `repo:${props.repositorio}:ref:refs/heads/${branch}`,
        },
      }),
    });

    // O `cdk deploy` só precisa assumir os papéis criados pelo `cdk bootstrap`;
    // são eles que de fato criam os recursos.
    role.addToPolicy(
      new iam.PolicyStatement({
        actions: ["sts:AssumeRole"],
        resources: [`arn:${this.partition}:iam::${this.account}:role/cdk-*`],
      }),
    );

    new CfnOutput(this, "DeployRoleArn", {
      value: role.roleArn,
      description: "Cadastre como secret AWS_DEPLOY_ROLE_ARN no GitHub",
    });
  }
}
