# Infraestrutura do CHICO na AWS

A API roda em **AWS Lambda** atrás de um **HTTP API do API Gateway**, descrita em código com **AWS CDK (TypeScript)** e publicada pelo **GitHub Actions** sem nenhuma chave de acesso guardada no GitHub.

```
Navegador / app Android
        │  HTTPS
        ▼
API Gateway (HTTP API) ── limite: 20 req/s, rajada de 40
        │
        ▼
Lambda Node 22 (ARM) ── src/lambda.js → mesmo app Express de src/app.js
        │                    │
        │                    └─ segredos lidos do SSM Parameter Store (/chico/prod/*)
        ▼
MongoDB Atlas
```

## Por que assim

| Decisão | Motivo |
| --- | --- |
| Lambda + HTTP API em vez de servidor sempre ligado | O CHICO tem uso em rajadas (manejo de manhã, consulta à tarde). Paga-se por requisição, e a demo fica no nível gratuito. |
| Mesmo `app.js` do servidor tradicional | Nada de reescrita: `src/index.js` continua servindo em desenvolvimento e `src/lambda.js` só embrulha o app com `serverless-http`. |
| Segredos no SSM Parameter Store | Parâmetros `SecureString` não custam nada, ficam criptografados e não aparecem no template nem nas variáveis da função. A função só tem permissão de ler o próprio prefixo. |
| Conexão com o Mongo reaproveitada | Aberta na primeira invocação e mantida enquanto o container estiver quente, com pool pequeno (`maxPoolSize: 2`). |
| Limite no API Gateway | Protege contra abuso e contra conta alta. O rate limit do Express continua valendo para login e cadastro, mas é por container, então o limite do Gateway é a barreira principal. |
| ARM (Graviton) | Cerca de 20% mais barato que x86 no Lambda, sem mudança no código. |
| Deploy por OIDC | O GitHub Actions recebe um token temporário a cada execução e só consegue assumir o papel de deploy a partir da branch `main` deste repositório. |
| Logs por 14 dias | O suficiente para investigar problema sem acumular custo de armazenamento. |

## Custo estimado

Para a demonstração e um uso pequeno (até alguns milhares de requisições por dia), **fica em US$ 0**:

| Serviço | Nível gratuito | Depois do gratuito |
| --- | --- | --- |
| Lambda | 1 milhão de requisições e 400 mil GB-s por mês, sempre | US$ 0,20 por milhão de requisições |
| API Gateway (HTTP API) | 1 milhão de chamadas por mês nos primeiros 12 meses | US$ 1,00 por milhão |
| SSM Parameter Store (padrão) | Sem custo | Sem custo |
| CloudWatch Logs | 5 GB por mês | US$ 0,50 por GB |
| MongoDB Atlas M0 | Gratuito | — |

Recomendado: criar um alerta de orçamento de US$ 1 em **Billing › Budgets** logo depois de criar a conta.

## Primeira publicação (uma vez só)

Tudo pelo navegador, no **AWS CloudShell** (o terminal que já vem no console da AWS, com Node, Git e a CLI instalados). Use a região **São Paulo (sa-east-1)**.

**1. Atlas:** em *Network Access*, libere `0.0.0.0/0`. O Lambda não tem IP fixo; a proteção fica por conta da senha forte do usuário do banco.

**2. Código e dependências:**

```bash
git clone https://github.com/welligton-cabral/chico.git
cd chico/chico-api && npm ci
cd ../infra && npm ci
```

**3. Segredos no SSM** (troque os valores entre `<>`):

```bash
P=/chico/prod
aws ssm put-parameter --name $P/MONGO_URI    --type SecureString --value '<string de conexão do Atlas>'
aws ssm put-parameter --name $P/JWT_SECRET   --type SecureString --value "$(openssl rand -hex 32)"
aws ssm put-parameter --name $P/JWT_EXPIRES_IN --type String --value '7d'
aws ssm put-parameter --name $P/CORS_ORIGINS --type String --value 'https://chico-seven-bice.vercel.app'
aws ssm put-parameter --name $P/DEMO_ENABLED --type String --value 'true'
```

Para mudar um valor depois, repita o comando com `--overwrite`. A função lê os parâmetros quando um container novo sobe, ou seja, em poucos minutos.

**4. Preparar a conta para o CDK e criar o papel de deploy do GitHub:**

```bash
npx cdk bootstrap
npx cdk deploy ChicoGithubDeploy
```

Anote o `DeployRoleArn` que aparece no final.

**5. Publicar a API:**

```bash
npx cdk deploy ChicoApi
```

O `ApiUrl` impresso no final é o endereço da API. Confira com `curl <ApiUrl>/health`.

**6. GitHub** (*Settings › Secrets and variables › Actions* do repositório):

- Secret `AWS_DEPLOY_ROLE_ARN` = o `DeployRoleArn` do passo 4
- Variable `AWS_DEPLOY_ENABLED` = `true`

A partir daí, todo push na `main` que mexa em `chico-api/` ou `infra/` roda os testes e publica sozinho (workflow **Deploy AWS**).

**7. Frontend:** na Vercel, defina `VITE_API_URL` com o `ApiUrl` (sem a barra no final) e faça um novo deploy.

## Desenvolvimento

```bash
cd infra
npm test          # testes do template (sem conta AWS)
npx cdk synth     # gera o CloudFormation e empacota o Lambda com esbuild
npx cdk diff      # compara com o que está publicado (precisa de credenciais)
```

O CI roda `tsc`, os testes e o `cdk synth` a cada push.

## Remover tudo

```bash
npx cdk destroy ChicoApi ChicoGithubDeploy
aws ssm delete-parameters --names $(aws ssm get-parameters-by-path --path /chico/prod --query 'Parameters[].Name' --output text)
```
