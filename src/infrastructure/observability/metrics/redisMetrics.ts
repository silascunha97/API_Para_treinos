import { Counter, Gauge, Histogram } from 'prom-client';
import { metricsRegistry } from './registry';
import { withSpan } from '../tracing/tracer';

// Instrumentação manual do Redis: a instrumentação oficial do OTel para ioredis
// (`@opentelemetry/instrumentation-ioredis`) ainda não suporta o ioredis 6.x instalado neste
// projeto (ver o comentário em observability/tracing/instrumentation.ts) — em vez de deixá-la
// registrada como um no-op silencioso, o Redis é instrumentado aqui manualmente com o mesmo
// tracer usado pelo resto da aplicação, seguindo a convenção semântica de bancos do OTel
// (`db.system`, `db.operation`).

export const redisOperationsTotal = new Counter({
  name: 'redis_operations_total',
  help: 'Total de operações executadas no Redis',
  labelNames: ['operation'] as const,
  registers: [metricsRegistry],
});

export const redisOperationDurationSeconds = new Histogram({
  name: 'redis_operation_duration_seconds',
  help: 'Duração das operações no Redis em segundos',
  labelNames: ['operation'] as const,
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1],
  registers: [metricsRegistry],
});

export const redisErrorsTotal = new Counter({
  name: 'redis_errors_total',
  help: 'Total de operações do Redis que resultaram em erro (inclui timeouts/conexão recusada)',
  labelNames: ['operation'] as const,
  registers: [metricsRegistry],
});

// 0 = desconectado, 1 = conectado. Atualizado pelos listeners registrados em
// observeRedisConnection() (ver RedisAdapter.ts), refletindo o estado real da conexão
// TCP com o Redis — ajuda a distinguir "Redis lento" de "Redis fora do ar".
export const redisConnectionUp = new Gauge({
  name: 'redis_connection_up',
  help: 'Estado da conexão com o Redis (1 = conectado, 0 = desconectado)',
  registers: [metricsRegistry],
});

/**
 * Envolve uma operação do Redis com métricas + span, sem qualquer chave/valor como label ou
 * atributo (só o nome da operação, ex. "get"/"set"/"del"/"keys" — cardinalidade fixa).
 */
export async function instrumentRedisOperation<T>(operation: string, fn: () => Promise<T>): Promise<T> {
  const endTimer = redisOperationDurationSeconds.startTimer({ operation });

  try {
    const result = await withSpan(`redis.${operation}`, fn, { 'db.system': 'redis', 'db.operation': operation });
    redisOperationsTotal.inc({ operation });
    return result;
  } catch (error) {
    redisErrorsTotal.inc({ operation });
    throw error;
  } finally {
    endTimer();
  }
}
