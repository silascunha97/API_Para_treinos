// Configuração central da camada de observabilidade (métricas, tracing, logging).
//
// Fica isolado em infrastructure/observability para que domain/application nunca precisem
// saber que Prometheus/OpenTelemetry existem — só este módulo (e o que o consome, também em
// infrastructure/main/presentation) lê variáveis de ambiente específicas de observabilidade.

/**
 * Liga/desliga o SDK de tracing (OpenTelemetry). Métricas Prometheus e health checks
 * continuam sempre ativos independente disso — são baratos, não fazem I/O de rede e não
 * dependem de um backend externo estar disponível.
 */
export function isTracingEnabled(): boolean {
  return process.env.OBSERVABILITY_ENABLED !== 'false';
}

export function getServiceName(): string {
  return process.env.OTEL_SERVICE_NAME || 'workout-tracker-api';
}

/**
 * Endpoint OTLP/HTTP para exportação de traces (ex.: Jaeger, Tempo, um Collector).
 * Não faz parte do contrato nenhuma dependência de um backend específico — trocar de
 * Jaeger para outro backend compatível com OTLP é só trocar esta variável de ambiente.
 */
export function getOtlpTracesEndpoint(): string {
  return process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4318/v1/traces';
}

export function getLogLevel(): string {
  return process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug');
}
