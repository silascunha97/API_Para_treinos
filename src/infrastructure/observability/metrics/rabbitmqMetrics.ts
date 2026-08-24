import { Counter, Histogram } from 'prom-client';
import { metricsRegistry } from './registry';

// Spans de publish/consume do RabbitMQ (com propagação de trace context via headers da
// mensagem) já vêm de `@opentelemetry/instrumentation-amqplib` (ver tracing/instrumentation.ts)
// — este módulo cuida só da parte de métricas Prometheus.

export const rabbitmqMessagesPublishedTotal = new Counter({
  name: 'rabbitmq_messages_published_total',
  help: 'Total de mensagens publicadas no RabbitMQ',
  labelNames: ['queue', 'status'] as const,
  registers: [metricsRegistry],
});

export const rabbitmqMessagesConsumedTotal = new Counter({
  name: 'rabbitmq_messages_consumed_total',
  help: 'Total de mensagens consumidas do RabbitMQ',
  labelNames: ['queue', 'status'] as const,
  registers: [metricsRegistry],
});

export const rabbitmqProcessingDurationSeconds = new Histogram({
  name: 'rabbitmq_processing_duration_seconds',
  help: 'Duração do processamento de uma mensagem consumida do RabbitMQ, em segundos',
  labelNames: ['queue'] as const,
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30],
  registers: [metricsRegistry],
});

export const rabbitmqErrorsTotal = new Counter({
  name: 'rabbitmq_errors_total',
  help: 'Total de falhas ao publicar ou processar mensagens do RabbitMQ',
  labelNames: ['queue', 'stage'] as const, // stage: "publish" | "consume"
  registers: [metricsRegistry],
});
