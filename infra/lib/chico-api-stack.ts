import * as path from "node:path";
import { CfnOutput, Duration, Stack, type StackProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import * as iam from "aws-cdk-lib/aws-iam";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as logs from "aws-cdk-lib/aws-logs";
import { NodejsFunction, OutputFormat } from "aws-cdk-lib/aws-lambda-nodejs";
import * as apigw from "aws-cdk-lib/aws-apigatewayv2";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";

export interface ChicoApiStackProps extends StackProps {
  /** Prefixo dos parâmetros no SSM, ex.: /chico/prod */
  ssmPrefix: string;
  /** Limite de requisições por segundo no API Gateway (protege custo e abuso). */
  rateLimit?: number;
  burstLimit?: number;
}

// Dependências opcionais do driver do MongoDB que o CHICO não usa.
// Ficam fora do bundle para o esbuild não tentar resolvê-las.
const OPCIONAIS_DO_MONGODB = [
  "kerberos",
  "@mongodb-js/zstd",
  "@aws-sdk/credential-providers",
  "gcp-metadata",
  "snappy",
  "socks",
  "aws4",
  "mongodb-client-encryption",
];

export class ChicoApiStack extends Stack {
  readonly apiUrl: string;

  constructor(scope: Construct, id: string, props: ChicoApiStackProps) {
    super(scope, id, props);

    const apiDir = path.join(__dirname, "..", "..", "chico-api");

    const fn = new NodejsFunction(this, "ApiFunction", {
      description: "API do CHICO (Express via serverless-http)",
      entry: path.join(apiDir, "src", "lambda.js"),
      handler: "handler",
      projectRoot: apiDir,
      depsLockFilePath: path.join(apiDir, "package-lock.json"),
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64, // mais barato que x86 no Lambda
      memorySize: 512,
      timeout: Duration.seconds(15),
      environment: {
        NODE_ENV: "production",
        SSM_PREFIX: props.ssmPrefix,
        NODE_OPTIONS: "--enable-source-maps",
      },
      bundling: {
        format: OutputFormat.CJS,
        target: "node22",
        minify: true,
        sourceMap: true,
        // O SDK v3 já vem no runtime do Lambda.
        externalModules: ["@aws-sdk/client-ssm", ...OPCIONAIS_DO_MONGODB],
      },
      logGroup: new logs.LogGroup(this, "ApiLogs", {
        retention: logs.RetentionDays.TWO_WEEKS,
      }),
    });

    // Só lê os próprios parâmetros, nada além do prefixo.
    fn.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["ssm:GetParametersByPath"],
        resources: [
          `arn:${this.partition}:ssm:${this.region}:${this.account}:parameter${props.ssmPrefix}`,
        ],
      }),
    );

    const httpApi = new apigw.HttpApi(this, "HttpApi", {
      apiName: "chico-api",
      description: "API do CHICO",
      createDefaultStage: false,
      // CORS é tratado pelo Express (CORS_ORIGINS), para ter uma regra só.
      defaultIntegration: new HttpLambdaIntegration("ApiIntegration", fn),
    });

    const stage = httpApi.addStage("DefaultStage", {
      stageName: "$default",
      autoDeploy: true,
      throttle: {
        rateLimit: props.rateLimit ?? 20,
        burstLimit: props.burstLimit ?? 40,
      },
    });

    this.apiUrl = stage.url;
    new CfnOutput(this, "ApiUrl", {
      value: stage.url,
      description: "Use este endereço em VITE_API_URL do chico-web",
    });
    new CfnOutput(this, "FunctionName", { value: fn.functionName });
  }
}
