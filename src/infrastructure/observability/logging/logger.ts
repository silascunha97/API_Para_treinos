import pino from 'pino';
import { trace } from '@opentelemetry/api';
import { getLogLevel } from '../config';

// Logger estruturado (JSON) central da aplicação. Substitui os console.log/console.error
// espalhados pelo código por algo que pode ser correlacionado com traces (traceId/spanId)
// e agregado por uma stack de logs (ex.: Grafana Loki, embora isso não faça parte deste
// projeto por ora).
//
// A correlação com o trace ativo é feita de forma centralizada via `mixin` (abaixo), não
// manualmente em cada `logger.info(...)`/`logger.error(...)` espalhado pelo código — todo
// log chamado dentro do contexto de uma requisição (ou de qualquer span ativo) ganha
// automaticamente trace_id/span_id/trace_flags, sem que quem loga precise saber que
// OpenTelemetry existe.
//
// `redact` garante que nunca vazam segredos/dados sensíveis nos logs, mesmo que algum
// objeto logado contenha esses campos por acidente (ex.: erro que carrega o payload
// original de uma requisição).
export const logger = pino({
  level: getLogLevel(),
  redact: {
    paths: [
      'password',
      'senha',
      'token',
      'accessToken',
      'refreshToken',
      'authorization',
      'cookie',
      'req.headers.authorization',
      'req.headers.cookie',
      '*.password',
      '*.senha',
      '*.token',
      '*.accessToken',
      '*.refreshToken',
      '*.cookie',
    ],
    censor: '[REDACTED]',
  },
  formatters: {
    level(label) {
      return { level: label };
    },
  },
  // Chamado pelo pino em toda chamada de log, antes de serializar a linha. É o ponto único
  // de integração Pino <-> OpenTelemetry: lê o span ativo (se houver) e injeta os campos
  // padrão de correlação log<->trace usados pelo Grafana (Tempo "trace-to-logs" e Loki
  // procuram por `trace_id`/`span_id` neste formato).
  mixin() {
    const span = trace.getActiveSpan();
    if (!span) return {};

    const { traceId, spanId, traceFlags } = span.spanContext();
    return {
      trace_id: traceId,
      span_id: spanId,
      trace_flags: traceFlags.toString(16).padStart(2, '0'),
    };
  },
});
