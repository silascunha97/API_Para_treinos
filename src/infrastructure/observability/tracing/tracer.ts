import { Attributes, SpanStatusCode, trace } from '@opentelemetry/api';

// Tracer nomeado da aplicação. Usado pelos pontos de instrumentação manuais (use cases,
// Prisma) para criar spans-filho do span HTTP/GraphQL ativo, mantendo a árvore:
//
//   HTTP -> GraphQL -> Resolver -> UseCase -> Repository -> Prisma -> PostgreSQL
//
// Quando o tracing está desligado (isTracingEnabled() === false em config.ts), o SDK global
// do OpenTelemetry nunca é iniciado e este tracer vira automaticamente um no-op fornecido
// pela própria @opentelemetry/api — nenhuma verificação extra é necessária aqui.
export const tracer = trace.getTracer('workout-tracker-api');

/**
 * Executa `fn` dentro de um span filho chamado `name`, marcando erro/sucesso automaticamente.
 * Helper fino sobre `tracer.startActiveSpan` para não espalhar o boilerplate de
 * try/catch/setStatus/end pelos pontos de instrumentação. `attributes` aceita atributos de
 * semantic conventions do OTel (ex.: `db.system`, `db.operation`) — nunca deve receber valores
 * de negócio (chaves de cache, argumentos de query, dados pessoais).
 */
export async function withSpan<T>(name: string, fn: () => Promise<T>, attributes: Attributes = {}): Promise<T> {
  return tracer.startActiveSpan(name, { attributes }, async (span): Promise<T> => {
    try {
      const result = await fn();
      span.setStatus({ code: SpanStatusCode.OK });
      return result;
    } catch (error) {
      span.recordException(error as Error);
      span.setStatus({ code: SpanStatusCode.ERROR, message: (error as Error)?.message });
      throw error;
    } finally {
      span.end();
    }
  });
}
