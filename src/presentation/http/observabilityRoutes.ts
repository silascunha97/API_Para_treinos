import { Application } from 'express';
import { metricsRegistry } from '../../infrastructure/observability/metrics/registry';
import { livenessHandler, readinessHandler } from '../../infrastructure/observability/health/health';

/**
 * Monta os endpoints REST de observabilidade (fora do /graphql): liveness, readiness e o
 * endpoint de scrape do Prometheus. Ficam em src/presentation/http porque são HTTP puro,
 * não GraphQL — mesma divisão de responsabilidade que presentation/graphql já usa para a
 * API principal.
 */
export function registerObservabilityRoutes(app: Application): void {
  app.get('/health', livenessHandler);
  app.get('/ready', readinessHandler);

  app.get('/metrics', async (_req, res) => {
    res.set('Content-Type', metricsRegistry.contentType);
    res.end(await metricsRegistry.metrics());
  });
}
