# 🏋️ Workout Tracker API

> **API backend para gerenciamento, acompanhamento e análise da evolução de treinos.**

O **Workout Tracker API** é um projeto backend desenvolvido para substituir planilhas estáticas por uma plataforma estruturada para registro de **sessões de treino, exercícios, séries, repetições e cargas**.

O projeto foi concebido como um laboratório prático de engenharia de software, com foco em **separação de responsabilidades, modelagem de domínio, arquitetura de software, persistência e construção de APIs**, utilizando **Clean Architecture**, conceitos de **Domain-Driven Design (DDD)** e uma API baseada em **GraphQL**.

Além das funcionalidades relacionadas ao domínio de treinos, o projeto possui um subsistema de **autenticação e autorização baseado em JWT, Bearer Token e Refresh Token Rotation**, mantendo os mecanismos de infraestrutura desacoplados das regras de negócio.

---

## 🎯 Objetivo

O projeto nasceu de um problema simples: planilhas conseguem armazenar dados de treino, mas dificultam a evolução para análises mais inteligentes.

A proposta é transformar o histórico de treino em dados estruturados que possam posteriormente ser utilizados para acompanhar:

* 📈 Progressão de carga;
* 💪 Evolução de força;
* 🔢 Volume semanal;
* 🏋️ Histórico de exercícios;
* ⏱️ Sessões de treinamento;
* 📊 Métricas de desempenho;
* 🔥 Indicadores relacionados ao gasto metabólico.

A arquitetura foi pensada para permitir que novas regras de negócio e métricas sejam adicionadas sem acoplar o domínio às tecnologias utilizadas na infraestrutura.

---

## ✨ Principais Características

* [x] Modelagem conceitual do domínio;
* [x] Modelo Entidade-Relacionamento (MER);
* [x] Modelo relacional;
* [x] PostgreSQL containerizado;
* [x] Prisma ORM;
* [x] TypeScript;
* [x] Estrutura baseada em Clean Architecture;
* [x] Separação entre domínio, aplicação e infraestrutura;
* [x] Contratos de repositórios;
* [x] Queries GraphQL;
* [x] Mutations GraphQL;
* [x] Autenticação JWT;
* [x] Bearer Token;
* [x] Refresh Token Rotation;
* [x] Hashing de senhas;
* [x] Proteção de resolvers GraphQL;
* [x] Testes automatizados;
* [ ] Métricas avançadas;
* [ ] Pipeline CI/CD;
* [ ] Deploy em ambiente Cloud.

---

# 🧠 Arquitetura

A aplicação utiliza uma organização inspirada em **Clean Architecture**, buscando manter as regras de negócio independentes de frameworks e detalhes de infraestrutura.

```text
┌─────────────────────────────────────────────────────┐
│                    Presentation                      │
│            GraphQL / Express / Middleware            │
└──────────────────────────┬──────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────┐
│                    Application                       │
│                DTOs / Use Cases                      │
└──────────────────────────┬──────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────┐
│                       Domain                         │
│        Entities / Errors / Repository Contracts     │
└──────────────────────────┬──────────────────────────┘
                           ▲
                           │
┌──────────────────────────┴──────────────────────────┐
│                   Infrastructure                     │
│             Prisma / PostgreSQL / Services          │
└─────────────────────────────────────────────────────┘
```

### Por que essa separação?

A principal preocupação arquitetural é evitar que regras de negócio dependam diretamente de:

* Prisma;
* PostgreSQL;
* Express;
* Apollo Server;
* bibliotecas de autenticação;
* detalhes de infraestrutura.

Dessa forma, os **Use Cases** dependem de contratos definidos pelo domínio, enquanto a infraestrutura fornece as implementações concretas.

Esse princípio também é aplicado ao subsistema de autenticação. Bibliotecas como `bcrypt` e `jsonwebtoken` não são utilizadas diretamente pelos casos de uso; elas são encapsuladas por abstrações e adapters específicos.

---

# 🔐 Autenticação e Autorização

O sistema possui um subsistema de autenticação e autorização **stateless** baseado em **JWT (JSON Web Token)**, utilizando o padrão **Bearer Token** para autenticação das requisições.

A gestão das sessões utiliza **Refresh Token Rotation**, com os tokens de renovação persistidos no PostgreSQL e associados ao usuário autenticado.

## Estratégia de autenticação

```text
┌──────────────┐
│    Cliente   │
└──────┬───────┘
       │
       │ e-mail + senha
       ▼
┌──────────────────────────┐
│ AutenticarComSenhaUseCase│
└────────────┬─────────────┘
             │
             ├── Hash / comparação
             │   de senha
             ▼
       ┌──────────────┐
       │   PostgreSQL │
       └──────────────┘
             │
             │ Tokens
             ▼
┌──────────────────────────┐
│       AuthPayload        │
│                          │
│ Access Token   → 15 min  │
│ Refresh Token  → 7 dias  │
└──────────────────────────┘
```

## Componentes

### Domínio

A camada de domínio define contratos para evitar que as regras de negócio dependam diretamente das bibliotecas utilizadas na infraestrutura.

* `IPasswordHasher` — abstração para hashing e comparação de senhas;
* `ITokenProvider` — abstração para geração e validação de tokens;
* `IUsuarioRepository` — contrato para persistência de usuários;
* `IRefreshTokenRepository` — contrato para gerenciamento dos Refresh Tokens.

### Infraestrutura

As implementações concretas ficam isoladas na camada de infraestrutura:

* `BcryptAdapter` — hashing e comparação assíncrona de senhas;
* `JwtAdapter` — geração e validação dos tokens JWT;
* `PrismaUsuarioRepository` — persistência de usuários através do Prisma;
* `PrismaRefreshTokenRepository` — persistência e controle dos Refresh Tokens.

Essa abordagem mantém as regras de negócio desacopladas de `bcrypt`, `jsonwebtoken` e Prisma.

### Application

A autenticação é organizada através de casos de uso:

* `CriarContaUseCase` — criação de usuário, hashing da senha e emissão inicial dos tokens;
* `AutenticarComSenhaUseCase` — autenticação por e-mail e senha e rotação dos Refresh Tokens.

### Presentation / GraphQL

A camada GraphQL é responsável pela integração da autenticação com a API:

* `AuthPayload` para retorno dos tokens;
* Inputs específicos para autenticação;
* `buildGraphQLContext` para extração do cabeçalho `Authorization`;
* suporte ao padrão `Authorization: Bearer <token>`;
* `requireAuth` para proteção de resolvers que exigem autenticação;
* factories para composição dos casos de uso de autenticação.

## Refresh Token Rotation

Os Refresh Tokens possuem ciclo de vida controlado e são persistidos no PostgreSQL.

O fluxo atual permite:

1. emitir um Refresh Token durante a autenticação;
2. associá-lo à sessão do usuário;
3. controlar sua expiração;
4. revogar o token utilizado;
5. emitir um novo Refresh Token durante a renovação da sessão.

```text
Refresh Token atual
        │
        ▼
┌───────────────────┐
│ Validação         │
│ Expiração         │
│ Revogação         │
└─────────┬─────────┘
          │
          ▼
   Token revogado
          │
          ├──────────────► Novo Access Token
          │
          └──────────────► Novo Refresh Token
```

## Parâmetros atuais

| Componente              | Estratégia   |
| ----------------------- | ------------ |
| Access Token            | JWT / Bearer |
| Expiração Access Token  | `15 minutos` |
| Refresh Token           | Rotacionável |
| Expiração Refresh Token | `7 dias`     |
| Persistência            | PostgreSQL   |
| ORM                     | Prisma       |
| Hash de senha           | Bcrypt       |
| API                     | GraphQL      |

A autenticação foi implementada como uma preocupação independente das regras específicas do domínio, permitindo que mecanismos de hashing, emissão de tokens ou persistência sejam substituídos sem alterar os casos de uso.

---

# 📂 Estrutura

```text
src/
│
├── @types/
├── config/
│
├── domain/
│   ├── entities/
│   ├── errors/
│   └── repositories/
│
├── application/
│   ├── dtos/
│   └── use-cases/
│       ├── auth/
│       ├── pessoa/
│       ├── treino/
│       └── exercicio/
│
├── infrastructure/
│   ├── database/
│   │   └── prisma/
│   ├── repositories/
│   └── services/
│
├── presentation/
│   ├── graphql/
│   │   ├── type-defs/
│   │   ├── resolvers/
│   │   └── context.ts
│   ├── http/
│   └── middlewares/
│
├── main/
│   ├── factories/
│   └── server.ts
│
└── index.ts
```

### Responsabilidade das camadas

| Camada           | Responsabilidade                           |
| ---------------- | ------------------------------------------ |
| `domain`         | Regras de negócio, entidades e contratos   |
| `application`    | Casos de uso e DTOs                        |
| `infrastructure` | Persistência e serviços externos           |
| `presentation`   | GraphQL, HTTP e middleware                 |
| `main`           | Composição de dependências e inicialização |

---

# 🧩 Domínio

O domínio atual é composto por quatro conceitos principais:

```text
Pessoa
   │
   │ 1:N
   ▼
SessaoTreino
   │
   │ 1:N
   ▼
Series
   │
   │ N:1
   ▼
Exercicio
```

### 👤 Pessoa

Representa o usuário/atleta e mantém informações físicas utilizadas pelo sistema.

Principais dados:

* `peso`;
* `altura`;
* `taxaMetabolicaBasal`.

### 🏋️ Exercicio

Representa o catálogo de exercícios disponíveis.

Principais dados:

* `nomeExercicio`;
* `grupoMuscular`;
* `permiteCarga`.

### ⏱️ SessaoTreino

Representa uma sessão de treinamento realizada por uma pessoa.

Principais dados:

* `dataHoraInicio`;
* `dataHoraFim`;
* `observacoes`.

### 🔢 Series

Representa a execução individual de um exercício dentro de uma sessão.

Principais dados:

* `numeroSerie`;
* `repsRealizadas`;
* `cargaAdicional`;
* `concluido`.

---

# 🗄️ Persistência

A persistência utiliza **PostgreSQL + Prisma ORM**.

O projeto utiliza `@map` e `@@map` para manter uma separação entre a convenção utilizada no código e a convenção utilizada no banco:

```text
TypeScript
camelCase
    │
    ▼
Prisma @map / @@map
    │
    ▼
PostgreSQL
snake_case
```

Exemplo:

```prisma
taxaMetabolicaBasal Decimal?
  @map("taxa_metabolica_basal")
```

Isso permite manter a legibilidade e convenções do TypeScript sem abrir mão de uma convenção consistente no banco de dados.

A persistência também é utilizada pelo subsistema de autenticação para armazenar usuários e Refresh Tokens.

---

# 🛠️ Stack

| Categoria       | Tecnologia            |
| --------------- | --------------------- |
| Runtime         | Node.js 20+           |
| Linguagem       | TypeScript            |
| API             | GraphQL               |
| GraphQL Server  | Apollo Server 4       |
| HTTP            | Express.js            |
| Banco de dados  | PostgreSQL 16         |
| ORM             | Prisma                |
| Autenticação    | JWT / Bearer Token    |
| Hash de senha   | Bcrypt                |
| Containerização | Docker                |
| Orquestração    | Docker Compose        |
| Desenvolvimento | `ts-node` / `nodemon` |
| Database GUI    | DBeaver               |

---

# 🐳 Ambiente de Desenvolvimento

O PostgreSQL é executado através de Docker, permitindo reproduzir o ambiente de desenvolvimento sem depender de uma instalação local do banco.

## Pré-requisitos

* Node.js `20+`;
* npm;
* Docker;
* Docker Compose.

## Clone

```bash
git clone https://github.com/silascunha97/API_Para_treinos.git

cd API_Para_treinos
```

## Instale as dependências

```bash
npm install
```

## Configure as variáveis de ambiente

Crie um arquivo `.env`:

```env
DATABASE_URL="postgresql://usuario:senha@localhost:5432/workout_tracker"
```

> Ajuste a URL conforme a configuração utilizada no `docker-compose.yml`.

## Suba a infraestrutura

```bash
docker-compose up -d
```

Verifique os containers:

```bash
docker-compose ps
```

## Sincronize o schema

```bash
npx prisma db push
```

## Execute a aplicação

```bash
npm run dev
```

---

# 🔑 Testando a Autenticação

Após iniciar a aplicação e sincronizar o banco de dados, as mutations GraphQL relacionadas à autenticação podem ser utilizadas para testar o fluxo de criação de conta e login.

### Fluxo conceitual

```text
Criar conta
    │
    ▼
Hash da senha
    │
    ▼
Persistência do usuário
    │
    ▼
Emissão de tokens
    │
    ├── Access Token
    │
    └── Refresh Token
             │
             ▼
       Persistência
             │
             ▼
     Renovação da sessão
             │
             ▼
     Rotação do token
```

O acesso a operações protegidas deve utilizar o cabeçalho:

```http
Authorization: Bearer <access_token>
```

---

# 📊 Observabilidade

A API possui uma camada de observabilidade completa — métricas (Prometheus), tracing distribuído (OpenTelemetry + Grafana Tempo) e logging estruturado correlacionado (pino) — capaz de responder, de ponta a ponta:

```text
Frontend
   │
   ▼
HTTP / Express 5
   │
   ▼
Apollo Server / GraphQL
   │
   ├────────────────► Prisma / PostgreSQL   (spans: prisma:client:*, prisma:engine:db_query)
   │
   ├────────────────► Redis                 (spans: redis.<op>, instrumentação manual)
   │
   └────────────────► RabbitMQ              (spans: publish / process, trace propagado nos headers)

        │
        ├──────── Métricas ────────► Prometheus ──► Grafana
        │
        ├──────── Traces ──────────► OTLP ──► Tempo ──┬─► Grafana (Explore/TraceQL)
        │                                              └─► metrics-generator ──► Prometheus (span metrics/service graph)
        │
        └──────── Logs ────────────► pino, JSON, com trace_id/span_id/trace_flags injetados via mixin()
```

Assim como a autenticação, a observabilidade foi implementada como uma preocupação de infraestrutura: `domain` e `application` não têm nenhuma dependência de Prometheus/OpenTelemetry/pino — tudo fica isolado em `src/infrastructure/observability/**` e é injetado pelas factories/`main`/`presentation`.

## Pontos de instrumentação

```text
HTTP (Express) ──► GraphQL (Apollo) ──► Use Case ──► Repository ──┬─► Prisma ──► PostgreSQL
      │                  │                   │                    ├─► Redis
      ▼                  ▼                   ▼                    └─► RabbitMQ
 httpMetrics.ts   graphqlMetrics.ts   useCaseMetrics.ts      prismaMetrics.ts / redisMetrics.ts / rabbitmqMetrics.ts
```

| Camada | Métricas | Tracing |
| ------ | -------- | ------- |
| HTTP | middleware Express (`httpMetrics.ts`), mede toda requisição, inclusive `/health`\`/ready`\`/metrics` | `@opentelemetry/instrumentation-http` |
| GraphQL | plugin do Apollo (`graphqlMetrics.ts`), por *operação* (campo raiz da seleção, nunca o `operationName` livre do cliente) | `@opentelemetry/instrumentation-graphql` (`allowValues: false`) |
| Use Case | `instrumentUseCase()` (`useCaseMetrics.ts`) envolve a instância nas factories — mesmo espírito do decorator `CachedExercicioRepository` já usado pro cache | span manual (`tracer.startActiveSpan`) |
| Prisma / PostgreSQL | client extension (`prismaMetrics.ts`) — duração/contagem/erro por `model`+`operation`, log de query lenta (> 200ms) | **`@prisma/instrumentation`** (spans oficiais `prisma:client:*`, `prisma:engine:db_query`) |
| Redis | `redisMetrics.ts` envolvendo cada método do `RedisAdapter` | **manual** — ver nota de compatibilidade abaixo |
| RabbitMQ | `rabbitmqMetrics.ts` envolvendo `publish`/`consume` do `RabbitMQAdapter` | **`@opentelemetry/instrumentation-amqplib`** (spans + propagação de trace context via headers da mensagem, automático) |

> **Nota de compatibilidade (Redis)**: `@opentelemetry/instrumentation-ioredis` (versão mais recente publicada, `0.69.0`) declara suporte a `ioredis@>=2.0.0 <6`; o projeto usa `ioredis@6.0.0`. Registrar essa instrumentação mesmo assim seria um no-op silencioso (a lib simplesmente não reconheceria o módulo e não instrumentaria nada). Em vez de fingir que o Redis está instrumentado, ele é instrumentado manualmente (`redisMetrics.ts`, mesmo `tracer` usado pelos Use Cases, atributos `db.system`/`db.operation`) — funcionalmente equivalente, só que explícito. Assim que o patch de suporte ao ioredis 6 for lançado no `opentelemetry-js-contrib`, dá pra trocar por `new IORedisInstrumentation()` em `tracing/instrumentation.ts` sem mexer no `RedisAdapter`.

## Endpoints

| Endpoint | Descrição |
| -------- | --------- |
| `GET /health` | Liveness — só confirma que o processo está de pé, sem checar dependências. |
| `GET /ready` | Readiness — executa `SELECT 1` no PostgreSQL (timeout de 2s), com um cache de ~2s do resultado para não virar uma avalanche de conexões contra um banco que já esteja sofrendo; `503` se o banco estiver indisponível. Redis/RabbitMQ não entram aqui de propósito (ver nota abaixo). |
| `GET /metrics` | Métricas no formato de texto do Prometheus. Separado do `/graphql`. |

> Por que `/ready` não checa Redis/RabbitMQ? `CachedExercicioRepository` já degrada de forma transparente para o Prisma quando o Redis falha (best-effort) — a API continua funcionalmente pronta mesmo com o cache fora do ar, então exigir Redis aqui derrubaria a readiness por uma dependência não crítica.

## Métricas expostas

| Métrica | Tipo | Labels | O que responde |
| ------- | ---- | ------ | --------------- |
| `http_requests_total` / `http_request_duration_seconds` / `http_request_errors_total` | counter / histogram / counter | `method`, `route`, `status_code` (+ `error_class`: `4xx`\|`5xx`) | A API está saudável? Está lenta? Erro do cliente ou do servidor? |
| `graphql_requests_total` / `graphql_request_duration_seconds` | counter / histogram | `operation`, `operation_type`, `status` | Qual operação GraphQL está lenta/com erro? |
| `use_case_executions_total` / `use_case_duration_seconds` / `use_case_errors_total` | counter / histogram / counter | `use_case`, `status` | Qual Use Case é mais usado/lento/com mais erro? |
| `db_queries_total` / `db_query_duration_seconds` / `db_query_errors_total` | counter / histogram / counter | `model`, `operation` | O problema está no banco? |
| `db_pool_connections_total` / `_idle` / `_waiting` | gauge | — | Pool saturado? (`waiting > 0` sustentado = sinal de esgotamento) |
| `redis_operations_total` / `redis_operation_duration_seconds` / `redis_errors_total` / `redis_connection_up` | counter / histogram / counter / gauge | `operation` | Redis lento, com erro, ou fora do ar? |
| `rabbitmq_messages_published_total` / `_consumed_total` / `rabbitmq_processing_duration_seconds` / `rabbitmq_errors_total` | counter / counter / histogram / counter | `queue`, `status`\|`stage` | Mensagens publicadas/consumidas, falhas, tempo de processamento. |
| `rabbitmq_queue_messages_ready`, `rabbitmq_queue_consumers`, ... | vários | — | Métricas **nativas** do plugin `rabbitmq_prometheus` do próprio RabbitMQ (job `rabbitmq` no Prometheus) — mensagens pendentes/consumers/conexões. |
| `pg_stat_activity_count`, `pg_database_size_bytes`, ... | vários | — | Métricas **nativas** do `postgres-exporter` (job `postgres`). |
| `process_cpu_seconds_total`, `nodejs_heap_size_used_bytes`, `nodejs_eventloop_lag_p99_seconds`, `nodejs_gc_duration_seconds`, ... (padrão do `prom-client`, sem prefixo customizado) | vários | — | CPU, heap, event loop lag, GC, uptime, handles ativos. |
| `process_uncaught_exceptions_total` / `process_unhandled_rejections_total` | counter | — | Exceções síncronas fatais / promises rejeitadas sem `.catch`. |

Nenhuma métrica usa `userId`, `email`, token ou GraphQL query completa como label — só dimensões com cardinalidade fixa e pequena, conhecidas em build-time (nomes de model/operation/use case/rota/fila).

## Tracing (OpenTelemetry + Grafana Tempo)

Toda requisição gera uma árvore de spans com o mesmo `traceId` do início ao fim — inclusive **atravessando o RabbitMQ**: o span de `publish` (produtor, dentro da requisição HTTP) e o span de `process` (consumidor, em outro momento/mesmo processo) aparecem no mesmo trace, porque `AmqplibInstrumentation` propaga o contexto via headers da mensagem AMQP automaticamente. Exemplo real (`finalizarSessaoTreino`, capturado durante a validação desta implementação):

```text
POST /graphql
 └─ graphql.validate / graphql.parse
     └─ mutation
         └─ graphql.resolve finalizarSessaoTreino
             └─ UseCase.FinalizarSessaoTreinoUseCase
                 ├─ prisma:client:db_query (SELECT sessao_treino ...)
                 ├─ prisma:client:db_query (UPDATE sessao_treino ...)
                 └─ publish <default>              [SPAN_KIND_PRODUCER]
                        └─ sessao_treino_finalizada process   [SPAN_KIND_CONSUMER, processo/momento separado]
```

O backend de traces é o **Grafana Tempo** (não Jaeger): é o backend de tracing nativo do Grafana, com busca por TraceQL direto no Explore, e o `metrics_generator` (habilitado em `observability/tempo/tempo.yaml`, processors `service-graphs` + `span-metrics`) deriva automaticamente métricas de taxa/latência por serviço/operação e o **service graph** a partir dos próprios traces recebidos, escrevendo no Prometheus via `remote_write` — validado durante a implementação: `traces_spanmetrics_calls_total{service="workout-tracker-api", span_name="..."}` aparece no Prometheus sem nenhuma métrica manual equivalente. Storage local (disco do container), sem precisar de S3/GCS só para rodar localmente. Trocar de backend depois é só mudar `OTEL_EXPORTER_OTLP_ENDPOINT` — nenhum código muda, porque o SDK exporta via OTLP genérico.

Nunca são capturados como atributo de span: argumentos de query GraphQL (`allowValues: false`), senha, tokens — inclusive a credencial na URL do RabbitMQ aparece redigida pela própria instrumentação (`amqp://guest:***@rabbitmq:5672`), e o `db.query.text` do Prisma contém SQL parametrizado (`$1`, `$2`...), nunca os valores literais — confirmado inspecionando traces reais durante a validação.

## Logging estruturado

`src/infrastructure/observability/logging/logger.ts` (pino) substitui os `console.log`/`console.error` da aplicação por JSON estruturado, com:

* `redact` automático de `password`, `senha`, `token`, `accessToken`, `refreshToken`, `authorization`, `cookie` — mesmo que apareçam aninhados em algum objeto logado por acidente;
* **correlação centralizada com o trace ativo via `mixin()`** — não é adicionado manualmente em cada `logger.info(...)`/`logger.error(...)` espalhado pelo código; todo log chamado dentro de um span ativo ganha automaticamente `trace_id`/`span_id`/`trace_flags`, no mesmo formato que o Grafana usa para pivotar de um log para o trace correspondente:

```json
{ "level": 30, "time": 1712345678901, "msg": "...", "trace_id": "...", "span_id": "...", "trace_flags": "01" }
```

## Erros de processo

`src/infrastructure/observability/metrics/processErrors.ts` registra handlers globais para as duas classes de falha "silenciosa" do Node:

* **`uncaughtException`** — loga com `logger.fatal` (trace_id incluso, se houver), incrementa `process_uncaught_exceptions_total` e encerra o processo (estado não é mais confiável depois disso — é a recomendação oficial do Node);
* **`unhandledRejection`** — loga com `logger.error`, incrementa `process_unhandled_rejections_total`, **não** derruba o processo (comum demais em bugs pontuais pra justificar tirar a API do ar).

## Variáveis de ambiente

| Variável | Default | Descrição |
| -------- | ------- | --------- |
| `OBSERVABILITY_ENABLED` | `true` | `false` desliga só o SDK de tracing. Métricas e health checks continuam ativos (não dependem de rede). |
| `OTEL_SERVICE_NAME` | `workout-tracker-api` | Nome do serviço nos traces. |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | `http://localhost:4318/v1/traces` | Endpoint OTLP/HTTP do backend de traces (Tempo no `docker-compose.yml`). |
| `OTEL_TRACES_SAMPLER` / `OTEL_TRACES_SAMPLER_ARG` | `parentbased_traceidratio` / `1` | Estratégia/taxa de amostragem — lidas pelo próprio SDK do ambiente. Em produção, reduza `OTEL_TRACES_SAMPLER_ARG` (ex.: `0.1`) via variável de ambiente, não editando código. |
| `LOG_LEVEL` | `debug` (dev) / `info` (produção) | Nível mínimo de log do pino. |

## Docker Compose

`docker compose up -d` sobe, além dos serviços já existentes, o stack completo de observabilidade:

| Serviço | Porta | UI/uso |
| ------- | ----- | ------ |
| `prometheus` | `9090` | Scrape de `api`, `postgres-exporter`, `rabbitmq` (plugin nativo). |
| `grafana` | `3001` | Dashboards + datasources provisionados automaticamente (usuário/senha `admin`/`admin`, só dev). |
| `tempo` | `3200` (API/datasource), `4318`/`4317` (OTLP) | Traces — sem UI própria; navegue por eles no **Grafana → Explore → Tempo**. |
| `postgres-exporter` | `9187` | Métricas nativas do PostgreSQL. |
| `rabbitmq` | `15692` (novo) | Plugin `rabbitmq_prometheus`, habilitado no boot do container — mensagens/filas/consumers nativos. |

Dashboards provisionados (`observability/grafana/dashboards/*.json`), na pasta "Workout Tracker API" do Grafana:

* **API Overview** — req/s, error rate (4xx/5xx), P50/P95/P99, distribuição de status HTTP, estado da app, CPU/heap/event loop/GC do Node.js, erros de processo;
* **GraphQL & Use Cases** — taxa e latência por operação GraphQL, queries vs mutations, execuções/latência/erros por Use Case;
* **Database** — duração e erros de query por model/operation (Prisma), pool de conexões (`pg.Pool`), conexões/tamanho do banco (`postgres-exporter`), estado do Redis;
* **Redis & RabbitMQ** — operações/latência/erros do Redis, publish/consume rate e falhas do RabbitMQ, tempo de processamento, mensagens prontas/consumers nativos da fila.

## Segurança e cardinalidade

* `/metrics`, Prometheus, Grafana e Tempo não devem ficar expostos publicamente em produção — a recomendação é mantê-los acessíveis só pela rede interna/VPN ou atrás de um reverse proxy autenticado (não implementado como código neste projeto, que é local/dev-first).
* Nenhum segredo (`DATABASE_URL`, `JWT_*`, tokens, credencial do RabbitMQ) aparece em métricas, logs ou spans — validado inspecionando traces reais (ver seção Tracing acima), não só por inspeção de código.
* GraphQL introspection continua seguindo a política de produção já existente (`introspection: NODE_ENV !== 'production'`), inalterada por esta implementação.
* CORS não foi alterado/ampliado.
* Labels de métricas são sempre um conjunto pequeno e fixo (nomes de model/operation/rota/use case/fila definidos em código), nunca uma string livre vinda do cliente.

## Fail-safe

A aplicação continua respondendo mesmo se toda a infraestrutura de observabilidade cair — validado subindo o stack completo e derrubando `tempo`/`prometheus`:

```text
docker compose stop tempo prometheus
curl http://localhost:4000/graphql   # continua respondendo normalmente
```

Isso funciona porque a exportação OTLP de traces é assíncrona/best-effort por design do SDK do OpenTelemetry, e o `prom-client` não faz nenhuma chamada de rede — ele só acumula contadores em memória até alguém chamar `GET /metrics`. Também foi validado que uma queda real do PostgreSQL vira `503` em `/ready`, um erro Prisma real (não mascarado, com `db_query_errors_total` incrementado) e volta a `200` assim que o banco se recupera — sem a API cair.

## Correlacionando métricas → traces → logs

1. No Grafana, um pico de latência ou erro num painel (ex.: P99 no dashboard **API Overview**) indica o intervalo de tempo problemático.
2. Abra **Explore → Tempo**, filtre pelo `service.name=workout-tracker-api` e a operação (ex.: `graphql.resolve finalizarSessaoTreino`) nesse intervalo — ou use o link "View exemplar"/"Trace to metrics" quando disponível a partir de um histograma.
3. Abra o trace: a árvore de spans mostra exatamente qual componente (GraphQL, Use Case, Prisma, Redis, RabbitMQ) consumiu o tempo, e se algum span está com `status: ERROR`.
4. Copie o `trace_id` do span e procure nos logs (`docker compose logs -f api | grep <trace_id>`) — como o `trace_id` é injetado automaticamente em todo log emitido dentro daquele trace (via `mixin()` do pino), a busca traz exatamente as linhas daquela requisição, com a mensagem de erro completa (algo que não cabe num atributo de span por razão de custo/cardinalidade).

## Troubleshooting

| Sintoma | Causa provável |
| ------- | --------------- |
| `/ready` retorna 503 | PostgreSQL fora do ar ou inacessível a partir do container da API. |
| Prometheus mostra um target como `down` | O serviço correspondente não subiu, ou `prometheus.yml` aponta pro host/porta errado (nomes de serviço do Compose: `api:4000`, `postgres-exporter:9187`, `rabbitmq:15692`). |
| Nenhum trace aparece no Tempo/Grafana | Confirme `OBSERVABILITY_ENABLED=true` e que `OTEL_EXPORTER_OTLP_ENDPOINT` aponta para `http://tempo:4318/v1/traces` (de dentro da rede Docker) — de fora do Docker, use `http://localhost:4318/v1/traces`. |
| RabbitMQ nunca aparece como consumidor (fila `sessao_treino_finalizada` sem consumer) | O container `rabbitmq` precisa estar `healthy` (healthcheck via `rabbitmq-diagnostics ping`) **antes** da API subir — sem isso, `startTreinoWorkers()` falha uma única vez no boot (sem retry) e a API segue sem consumidor, de propósito (fail-safe). Reinicie o container `api` depois do `rabbitmq` ficar saudável. |
| Dashboards do Grafana aparecem vazios | Gere tráfego — os painéis usam `rate(...)`, que exige pelo menos duas amostras dentro da janela de tempo selecionada. |
| Erro "Invalid username or password" no Grafana | O volume `grafana_data` é persistente; `GF_SECURITY_ADMIN_PASSWORD` só é aplicado na primeira inicialização. Se as credenciais foram alteradas depois, remova o volume (`docker volume rm api_para_treinos_grafana_data`) e suba de novo. |

---

# 📊 Modelo de Dados

A estrutura atual do banco pode ser resumida da seguinte maneira:

```text
┌──────────────┐
│    Pessoa    │
├──────────────┤
│ id           │
│ peso         │
│ altura       │
│ taxaMetab... │
└──────┬───────┘
       │
       │ 1:N
       ▼
┌──────────────────┐
│   SessaoTreino   │
├──────────────────┤
│ idSessao         │
│ idPessoa         │
│ dataHoraInicio   │
│ dataHoraFim      │
│ observacoes      │
└────────┬─────────┘
         │
         │ 1:N
         ▼
┌──────────────────┐       N:1       ┌────────────────┐
│      Series      │─────────────────│    Exercicio   │
├──────────────────┤                 ├────────────────┤
│ idSerie          │                 │ idExercicio    │
│ idSessao         │                 │ nomeExercicio  │
│ idExercicio      │                 │ grupoMuscular  │
│ numeroSerie      │                 │ permiteCarga   │
│ repsRealizadas   │                 └────────────────┘
│ cargaAdicional   │
│ concluido        │
└──────────────────┘
```

A camada de autenticação adiciona ainda entidades relacionadas à identidade e gerenciamento de sessão:

```text
┌──────────────┐
│   Usuario    │
└──────┬───────┘
       │
       │ 1:N
       ▼
┌──────────────────┐
│   RefreshToken   │
├──────────────────┤
│ id               │
│ usuarioId        │
│ expiraEm         │
│ revogado         │
└──────────────────┘
```

---

# 📐 Decisões Arquiteturais

## Repository Pattern

O domínio define contratos para os repositórios, enquanto a infraestrutura fornece as implementações.

```text
Domain
   │
   └── IPessoaRepository
             ▲
             │ implements
             │
Infrastructure
   │
   └── PrismaPessoaRepository
```

O mesmo princípio é aplicado aos mecanismos relacionados à autenticação:

```text
Domain
   │
   ├── IUsuarioRepository
   ├── IRefreshTokenRepository
   ├── IPasswordHasher
   └── ITokenProvider
             ▲
             │ implements
             │
Infrastructure
   │
   ├── PrismaUsuarioRepository
   ├── PrismaRefreshTokenRepository
   ├── BcryptAdapter
   └── JwtAdapter
```

Isso reduz o acoplamento entre os casos de uso e os mecanismos concretos de persistência e segurança.

---

## Use Cases

As operações da aplicação são organizadas em casos de uso, evitando concentrar regras de negócio diretamente nos resolvers.

Exemplos:

```text
CriarPessoaUseCase
ObterMetabolismoUseCase
IniciarSessaoTreinoUseCase
CadastrarExercicioUseCase

CriarContaUseCase
AutenticarComSenhaUseCase
```

---

## GraphQL

O GraphQL é utilizado como camada de apresentação da API, permitindo estruturar queries e mutations de acordo com as necessidades do cliente.

A autenticação é integrada ao contexto GraphQL, permitindo que resolvers protegidos verifiquem a identidade do usuário através do Access Token.

O endpoint de desenvolvimento é:

```text
http://localhost:4000/graphql
```

---

# 📈 Roadmap

## 01 — Modelagem

* [x] Requisitos funcionais;
* [x] Modelo Entidade-Relacionamento;
* [x] Modelo relacional;
* [x] Cardinalidades;
* [x] Definição das entidades.

## 02 — Banco de Dados

* [x] PostgreSQL;
* [x] DDL;
* [x] Chaves primárias;
* [x] Chaves estrangeiras;
* [x] Integridade referencial;
* [x] Prisma Schema;
* [x] Modelagem de usuários;
* [x] Persistência de Refresh Tokens.

## 03 — Infraestrutura

* [x] Dockerfile;
* [x] Docker Compose;
* [x] PostgreSQL containerizado;
* [x] `.dockerignore`;
* [x] Variáveis de ambiente;
* [x] Healthcheck.

## 04 — Backend

* [x] Node.js;
* [x] TypeScript;
* [x] Configuração do projeto;
* [x] Estrutura arquitetural;
* [x] Implementação dos Use Cases;
* [x] Implementação dos resolvers;
* [x] Abstrações de autenticação;
* [x] JWT;
* [x] Bearer Token;
* [x] Refresh Token Rotation.

## 05 — GraphQL

* [x] Apollo Server;
* [x] TypeDefs;
* [x] Queries;
* [x] Mutations;
* [x] Validação de inputs;
* [x] Tratamento global de erros;
* [x] Contexto de autenticação;
* [x] Proteção de resolvers.

## 06 — Métricas

* [x] Volume total de carga;
* [x] Progressão de força;
* [x] Histórico de desempenho;
* [x] Indicadores metabólicos;
* [x] Análise de progressão.

### Fórmula inicial

```text
Volume Total = Séries × Repetições × Carga
```

## 07 — Qualidade

* [x] Jest;
* [ ] Supertest;
* [x] Testes unitários;
* [ ] Testes de integração;
* [ ] ESLint;
* [ ] Prettier.

## 08 — DevOps

* [ ] GitHub Actions;
* [ ] CI;
* [ ] Build de imagem de produção;
* [ ] Container Registry;
* [ ] Deploy;
* [x] Monitoramento (Prometheus + Grafana + OpenTelemetry — ver [📊 Observabilidade](#-observabilidade));
* [x] Logs (logging estruturado com pino, correlacionado por traceId/spanId).

---

# 🧪 Testes Automatizados

A aplicação possui uma estratégia de testes automatizados orientada à
validação das regras de negócio e do comportamento dos casos de uso.

A suíte utiliza **Jest** como framework de testes e prioriza testes
isolados, mantendo dependências externas controladas durante a execução.

## Estratégia de Testes

A estratégia segue a separação arquitetural do projeto:

```text
                    ┌──────────────────────┐
                    │   Integration Tests  │
                    └──────────┬───────────┘
                               │
                    ┌──────────▼───────────┐
                    │    GraphQL / API     │
                    └──────────┬───────────┘
                               │
                    ┌──────────▼───────────┐
                    │      Use Cases       │
                    └──────────┬───────────┘
                               │
                    ┌──────────▼───────────┐
                    │ Domain / Business    │
                    │       Rules          │
                    └───────────────────────┘
```

Neste estágio, o foco está nos **testes unitários**, especialmente na
validação das regras de negócio e dos casos de uso, mantendo a infraestrutura
externa isolada durante a execução.

---

## 🧩 Testes Unitários

Os testes unitários têm como objetivo verificar o comportamento de cada
unidade de negócio de forma independente.

A estratégia contempla a validação de:

- Entidades do domínio;
- Regras de negócio;
- Use Cases;
- Validações;
- Tratamento de erros;
- Comportamentos esperados das dependências.

A intenção é garantir que alterações em determinada regra de negócio possam
ser validadas sem depender diretamente do banco de dados, servidor GraphQL
ou outros serviços externos.

### Isolamento das Dependências

As dependências utilizadas pelos Use Cases podem ser substituídas por mocks
ou implementações controladas durante os testes.

```text
             Use Case
                │
       ┌────────┴────────┐
       │                 │
       ▼                 ▼
 Repository Mock    Service Mock
       │                 │
       └────────┬────────┘
                │
                ▼
          Test Assertions
```

Esse isolamento permite verificar o comportamento da aplicação sem que o
resultado do teste dependa diretamente do PostgreSQL, Prisma ou de outros
componentes de infraestrutura.

---

## 🔬 Cenários Testados

A suíte contempla cenários de sucesso e falha.

### Cenários positivos

- Deve executar a operação quando os dados são válidos;
- Deve retornar o resultado esperado;
- Deve chamar as dependências necessárias;
- Deve respeitar as regras de negócio definidas.

### Cenários negativos

- Deve rejeitar dados inválidos;
- Deve lançar os erros de domínio esperados;
- Deve impedir operações que violem regras de negócio;
- Deve tratar corretamente dependências que retornam falhas.

---

## 🧪 Execução dos Testes

Para executar toda a suíte:

```bash
npm test
```

Para executar os testes em modo de observação:

```bash
npm run test:watch
```

Para executar os testes com relatório de cobertura:

```bash
npm run test:coverage
```

> Os comandos acima devem refletir os scripts configurados no `package.json`.

---

## 📊 Cobertura

A cobertura de testes é utilizada como indicador complementar da qualidade
da suíte.

O objetivo não é simplesmente atingir uma porcentagem elevada de cobertura,
mas garantir que os principais comportamentos e caminhos críticos da
aplicação estejam protegidos por testes automatizados.

```text
Domain
   │
   ├── Regras de negócio
   │
   └── Entidades
          │
          ▼
       Use Cases
          │
          ▼
    Testes Unitários
          │
          ▼
     Test Assertions
```

---

## 🧱 Organização

Os testes acompanham a organização arquitetural da aplicação, mantendo uma
relação clara entre código de produção e código de teste.

```text
src/
├── domain/
├── application/
├── infrastructure/
└── presentation/

tests/
├── domain/
├── application/
├── infrastructure/
└── presentation/
```

A organização poderá evoluir conforme novos níveis de teste forem
adicionados.

---

## 🚧 Próximas Etapas

A estratégia de qualidade será expandida progressivamente:

- [x] Configuração do Jest;
- [x] Testes unitários;
- [ ] Testes de integração;
- [ ] Testes dos resolvers GraphQL;
- [ ] Testes de autenticação;
- [ ] Testes de persistência;
- [ ] Relatório de cobertura integrado ao CI;
- [ ] Execução automática dos testes via GitHub Actions.

---

# 🚧 Status

**Em desenvolvimento — MVP**

O projeto está sendo desenvolvido de maneira incremental, partindo da modelagem do domínio e infraestrutura e avançando progressivamente para regras de negócio, autenticação, API GraphQL, testes automatizados e CI/CD.

### Progresso atual

```text
Modelagem              ████████████████████ 100%
Infraestrutura         ████████████████████ 100%
Node.js + TypeScript   ████████████████████ 100%
Prisma                 ███████████████████░  90%
Autenticação           ████████████████████ 100%
GraphQL                █████████████████░░░  85%
CRUD                   █████░░░░░░░░░░░░░░░  25%
Métricas               ████████████████████ 100%
Testes                 ██████████░░░░░░░░░░  50%
CI/CD                  ░░░░░░░░░░░░░░░░░░░░   0%
```

> Os percentuais representam o estágio atual de desenvolvimento do projeto e não métricas automatizadas de cobertura ou qualidade.

---

# 🎓 Objetivos Técnicos

Este projeto também funciona como laboratório prático para aprofundar conhecimentos em:

* Arquitetura de software;
* Clean Architecture;
* Domain-Driven Design;
* Modelagem de dados;
* PostgreSQL;
* Prisma ORM;
* GraphQL;
* TypeScript;
* Autenticação e autorização;
* JWT;
* Refresh Token Rotation;
* Docker;
* Testes automatizados;
* CI/CD;
* DevOps.

---

# 🔭 Próximos Passos

A evolução planejada segue esta ordem:

```text
Modelagem
    ↓
Persistência
    ↓
Arquitetura
    ↓
Use Cases
    ↓
Autenticação
    ↓
GraphQL
    ↓
CRUD
    ↓
Regras de negócio
    ↓
Métricas
    ↓
Testes
    ↓
CI/CD
    ↓
Deploy
```

---

# 📄 Licença

O projeto está atualmente em desenvolvimento e ainda não possui uma licença pública definida.

---

<div align="center">

**Workout Tracker API**

Backend desenvolvido com TypeScript, GraphQL, Prisma e PostgreSQL.

</div>
