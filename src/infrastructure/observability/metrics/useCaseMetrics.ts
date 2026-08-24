import { Counter, Histogram } from 'prom-client';
import { metricsRegistry } from './registry';
import { withSpan } from '../tracing/tracer';

export const useCaseExecutionsTotal = new Counter({
  name: 'use_case_executions_total',
  help: 'Total de execuções de Use Cases da camada de aplicação',
  labelNames: ['use_case', 'status'] as const,
  registers: [metricsRegistry],
});

export const useCaseDurationSeconds = new Histogram({
  name: 'use_case_duration_seconds',
  help: 'Duração da execução de Use Cases em segundos',
  labelNames: ['use_case'] as const,
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [metricsRegistry],
});

export const useCaseErrorsTotal = new Counter({
  name: 'use_case_errors_total',
  help: 'Total de erros lançados por Use Cases',
  labelNames: ['use_case'] as const,
  registers: [metricsRegistry],
});

interface Executable {
  execute(...args: unknown[]): Promise<unknown>;
}

/**
 * Envolve um Use Case já instanciado com métricas (execuções/duração/erros) e um span de
 * tracing em volta do `execute(...)`, sem alterar sua classe nem seu contrato — o mesmo
 * espírito do decorator já usado em CachedExercicioRepository, só que aplicado a Use Cases
 * em vez de Repositories.
 *
 * É usado exclusivamente nas factories (composition root em src/main/factories), nunca
 * dentro de domain/application — assim os Use Cases continuam sem qualquer dependência de
 * Prometheus/OpenTelemetry.
 *
 * Implementado com Proxy para preservar o tipo exato de T (inclusive a assinatura de
 * `execute`, que varia de Use Case para Use Case) sem precisar de um cast em cada call site.
 */
export function instrumentUseCase<T extends Executable>(name: string, useCase: T): T {
  return new Proxy(useCase, {
    get(target, prop, receiver) {
      if (prop !== 'execute') {
        return Reflect.get(target, prop, receiver);
      }

      return async (...args: unknown[]) => {
        const endTimer = useCaseDurationSeconds.startTimer({ use_case: name });

        try {
          const result = await withSpan(`UseCase.${name}`, () => target.execute(...args));
          useCaseExecutionsTotal.inc({ use_case: name, status: 'success' });
          return result;
        } catch (error) {
          useCaseExecutionsTotal.inc({ use_case: name, status: 'error' });
          useCaseErrorsTotal.inc({ use_case: name });
          throw error;
        } finally {
          endTimer();
        }
      };
    },
  }) as T;
}
