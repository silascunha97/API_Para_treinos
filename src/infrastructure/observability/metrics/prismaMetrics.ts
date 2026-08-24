import { Counter, Histogram } from 'prom-client';
import { metricsRegistry } from './registry';
import { logger } from '../logging/logger';

export const dbQueriesTotal = new Counter({
  name: 'db_queries_total',
  help: 'Total de queries executadas pelo Prisma',
  labelNames: ['model', 'operation'] as const,
  registers: [metricsRegistry],
});

export const dbQueryDurationSeconds = new Histogram({
  name: 'db_query_duration_seconds',
  help: 'Duração das queries do Prisma em segundos',
  labelNames: ['model', 'operation'] as const,
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
  registers: [metricsRegistry],
});

export const dbQueryErrorsTotal = new Counter({
  name: 'db_query_errors_total',
  help: 'Total de queries do Prisma que resultaram em erro',
  labelNames: ['model', 'operation'] as const,
  registers: [metricsRegistry],
});

// Query considerada "lenta" o suficiente pra logar um aviso — ajuda a responder "o banco
// está causando o problema?" sem precisar ir ao Grafana pra cada request individual.
const SLOW_QUERY_THRESHOLD_MS = 200;

type PrismaQueryArgs = {
  model?: string;
  operation: string;
  args: unknown;
  query: (args: unknown) => Promise<unknown>;
};

/**
 * Client extension do Prisma (`$extends`) que instrumenta toda query executada pelo client
 * com métricas e log de queries lentas — sem qualquer repositório precisar saber que isso
 * existe, já que a extensão é aplicada uma única vez no client singleton (src/lib/prisma.ts).
 *
 * Não cria spans de tracing aqui: quem faz isso agora é `@prisma/instrumentation`
 * (`PrismaInstrumentation`, registrada em tracing/instrumentation.ts), que é a instrumentação
 * OTel oficial do Prisma e produz spans reais do motor de query (`prisma:client:operation`,
 * `prisma:engine:db_query`...) — criar um span manual aqui em cima duplicaria essa árvore
 * sem agregar informação.
 *
 * Nunca loga/expõe SQL bruto ou os `args` da query (podem conter senha com hash, tokens,
 * dados pessoais) — só o nome do model e da operação, que têm cardinalidade fixa e pequena
 * (definida pelo schema do Prisma).
 */
export const withPrismaObservability = {
  name: 'observability',
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }: PrismaQueryArgs) {
        const modelLabel = model || 'raw';
        const endTimer = dbQueryDurationSeconds.startTimer({ model: modelLabel, operation });

        try {
          const result = await query(args);
          dbQueriesTotal.inc({ model: modelLabel, operation });
          return result;
        } catch (error) {
          dbQueryErrorsTotal.inc({ model: modelLabel, operation });
          throw error;
        } finally {
          const durationSeconds = endTimer();
          if (durationSeconds * 1000 > SLOW_QUERY_THRESHOLD_MS) {
            logger.warn(
              { model: modelLabel, operation, durationMs: Math.round(durationSeconds * 1000) },
              'Query lenta detectada no Prisma'
            );
          }
        }
      },
    },
  },
};
