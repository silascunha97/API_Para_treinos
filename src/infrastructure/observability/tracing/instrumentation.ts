// Bootstrap do SDK de tracing do OpenTelemetry.
//
// IMPORTANTE: este arquivo precisa ser importado ANTES de qualquer módulo que ele instrumenta
// (http, express, graphql, amqplib, @prisma/client) ser exigido em qualquer lugar do processo
// — é assim que a auto-instrumentação do Node consegue "interceptar" o require desses módulos
// e envolver suas funções com criação de spans. Por isso ele é importado como a primeira linha
// depois de `dotenv/config` em src/main/app.ts, e nada mais neste arquivo importa
// express/http/amqplib diretamente.
//
// Se o exporter OTLP estiver indisponível (Jaeger fora do ar, endpoint errado, rede caiu), o
// exportador do OpenTelemetry falha de forma assíncrona e best-effort: ele não lança exceção
// síncrona nem bloqueia a aplicação — a API continua respondendo normalmente, só sem traces.
import { NodeSDK } from '@opentelemetry/sdk-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';
import { GraphQLInstrumentation } from '@opentelemetry/instrumentation-graphql';
import { AmqplibInstrumentation } from '@opentelemetry/instrumentation-amqplib';
import { PrismaInstrumentation } from '@prisma/instrumentation';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { ATTR_SERVICE_NAME } from '@opentelemetry/semantic-conventions';
import { diag, DiagConsoleLogger, DiagLogLevel } from '@opentelemetry/api';
import { getOtlpTracesEndpoint, getServiceName, isTracingEnabled } from '../config';

// Auditoria de compatibilidade (package.json / node_modules no momento em que isto foi
// escrito): `@opentelemetry/instrumentation-ioredis@0.69.0` (a versão mais recente
// publicada) declara suporte a `ioredis@>=2.0.0 <6`, mas o projeto usa `ioredis@6.0.0` — ou
// seja, a instrumentação oficial para Redis ainda NÃO cobre a versão instalada (o patch de
// suporte ao ioredis 6 ainda não foi lançado no `opentelemetry-js-contrib`). Registrá-la
// mesmo assim seria um no-op silencioso (o `InstrumentationNodeModuleDefinition` simplesmente
// não bate com a versão e não instrumenta nada), então em vez de fingir que está instrumentado
// o Redis é instrumentado manualmente em `RedisAdapter` (spans via o mesmo `tracer`/`withSpan`
// usado para Use Cases, métricas via `redisMetrics.ts`) — mesma técnica, só que explícita.
// `amqplib@2.0.1` e `@prisma/client@7.9.1`, por outro lado, estão dentro do range suportado
// pelas instrumentações oficiais abaixo, então essas usam a instrumentação real do OTel.

let sdk: NodeSDK | undefined;

if (isTracingEnabled()) {
  if (process.env.NODE_ENV !== 'production') {
    diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.ERROR);
  }

  sdk = new NodeSDK({
    resource: resourceFromAttributes({ [ATTR_SERVICE_NAME]: getServiceName() }),
    traceExporter: new OTLPTraceExporter({ url: getOtlpTracesEndpoint() }),
    // Sampler é lido automaticamente do ambiente (OTEL_TRACES_SAMPLER /
    // OTEL_TRACES_SAMPLER_ARG) pelo próprio NodeSDK quando `sampler` não é informado
    // explicitamente aqui — assim dev/produção controlam sampling só via variável de
    // ambiente, sem precisar mudar código.
    //
    // Sem `metricReaders`, o NodeSDK tenta montar um exporter OTLP de métricas sozinho
    // (a partir do mesmo OTEL_EXPORTER_OTLP_ENDPOINT usado pelas traces) e falha
    // silenciosamente a cada ciclo contra o Jaeger, que só fala /v1/traces. Métricas já são
    // cobertas de ponta a ponta pelo Prometheus/prom-client (ver observability/metrics/**) —
    // o pipeline de métricas do próprio OpenTelemetry não é usado neste projeto, então fica
    // desligado explicitamente aqui em vez de deixar esse ruído nos logs.
    metricReaders: [],
    instrumentations: [
      new HttpInstrumentation(),
      new ExpressInstrumentation(),
      new GraphQLInstrumentation({
        // Nunca captura argumentos/valores das queries GraphQL nos spans (podem conter
        // senha, email, dados pessoais). allowValues:false já é o default da lib —
        // deixado explícito aqui para não depender de um default implícito.
        allowValues: false,
        // Limita profundidade/achata a árvore de resolvers pra não estourar cardinalidade
        // de spans em uma requisição com muitos campos aninhados.
        depth: 4,
        ignoreTrivialResolveSpans: true,
      }),
      // Cria spans de publish/consume no RabbitMQ e propaga o trace context através dos
      // headers da mensagem AMQP automaticamente (mecanismo oficial do OTel, via
      // @opentelemetry/core) — é assim que o span de processamento da mensagem no worker
      // (processo separado do que publicou) aparece como filho do mesmo trace que originou
      // a publicação, sem nenhum código manual de propagação de contexto.
      new AmqplibInstrumentation(),
      // Instrumentação oficial do Prisma: registra o "tracing helper" global que o motor de
      // query do Prisma usa para emitir seus próprios spans (prisma:client:*,
      // prisma:engine:db_query...). As métricas de duração/contagem/erro por
      // model+operation continuam vindo da client extension manual em prismaMetrics.ts —
      // só o span passou a ser responsabilidade desta instrumentação oficial, para não
      // duplicar spans.
      new PrismaInstrumentation(),
    ],
  });

  sdk.start();
}

/**
 * Encerra o SDK de tracing de forma graciosa, dando um flush final nos spans pendentes
 * antes do processo morrer. Chamado no shutdown (SIGTERM/SIGINT) em src/main/app.ts.
 * É um no-op seguro quando o tracing está desligado ou já não foi iniciado.
 */
export async function shutdownTracing(): Promise<void> {
  await sdk?.shutdown().catch((err) => {
    // Não deixa uma falha no shutdown do tracing impedir o resto do desligamento gracioso.
    diag.error('Falha ao encerrar o SDK de tracing', err);
  });
}
