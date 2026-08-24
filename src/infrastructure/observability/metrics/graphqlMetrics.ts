import { Counter, Histogram } from 'prom-client';
import { ApolloServerPlugin, BaseContext } from '@apollo/server';
import { FieldNode, OperationDefinitionNode } from 'graphql';
import { metricsRegistry } from './registry';

export const graphqlRequestsTotal = new Counter({
  name: 'graphql_requests_total',
  help: 'Total de operações GraphQL executadas',
  labelNames: ['operation', 'operation_type', 'status'] as const,
  registers: [metricsRegistry],
});

export const graphqlRequestDurationSeconds = new Histogram({
  name: 'graphql_request_duration_seconds',
  help: 'Duração das operações GraphQL em segundos',
  labelNames: ['operation', 'operation_type', 'status'] as const,
  buckets: [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [metricsRegistry],
});

/**
 * Deriva o label `operation` a partir do campo raiz da seleção GraphQL (ex.:
 * "autenticarComSenha", "iniciarSessaoTreino"), e não do `operationName` que o cliente
 * escolhe livremente ao enviar a requisição.
 *
 * Isso é deliberado: `operationName` é uma string arbitrária controlada pelo cliente, então
 * usá-la como label do Prometheus permitiria que qualquer requisição inflasse a
 * cardinalidade da métrica só variando esse nome. O campo raiz da seleção, por outro lado,
 * precisa bater com um campo real de Query/Mutation do schema — um conjunto fixo e pequeno,
 * conhecido em build-time, do mesmo jeito que o pedido original de instrumentação
 * exemplifica (`operation="autenticarComSenha"`).
 */
export function extractOperationLabel(
  operation: OperationDefinitionNode | undefined,
  operationName?: string | null
): string {
  const firstSelection = operation?.selectionSet.selections[0];
  if (firstSelection?.kind === 'Field') {
    return (firstSelection as FieldNode).name.value;
  }

  return operationName || 'anonymous';
}

/**
 * Plugin do Apollo Server que registra métricas Prometheus por operação GraphQL (query vs
 * mutation, sucesso vs erro, duração). Não cria/gerencia spans de tracing — isso já é feito
 * pela auto-instrumentação `@opentelemetry/instrumentation-graphql` registrada em
 * tracing/instrumentation.ts; este plugin só cuida da parte de métricas.
 */
export function createGraphQLMetricsPlugin<TContext extends BaseContext = BaseContext>(): ApolloServerPlugin<TContext> {
  return {
    async requestDidStart() {
      const startedAt = process.hrtime.bigint();
      let operationLabel = 'anonymous';
      let operationType = 'unknown';
      let hasErrors = false;

      return {
        async didResolveOperation(requestContext) {
          operationType = requestContext.operation?.operation || 'unknown';
          operationLabel = extractOperationLabel(requestContext.operation, requestContext.operationName);
        },
        async didEncounterErrors() {
          hasErrors = true;
        },
        async willSendResponse() {
          const durationSeconds = Number(process.hrtime.bigint() - startedAt) / 1e9;
          const labels = {
            operation: operationLabel,
            operation_type: operationType,
            status: hasErrors ? 'error' : 'success',
          };

          graphqlRequestsTotal.inc(labels);
          graphqlRequestDurationSeconds.observe(labels, durationSeconds);
        },
      };
    },
  };
}
