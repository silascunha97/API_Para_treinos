import { Counter, Histogram } from 'prom-client';
import { NextFunction, Request, Response } from 'express';
import { metricsRegistry } from './registry';

// Métricas HTTP no nível de transporte (Express), antes de qualquer coisa saber se a
// requisição é GraphQL ou não. Complementa graphqlMetrics.ts, que dá granularidade por
// operação GraphQL dentro do único endpoint POST /graphql.
//
// Sem label separada de "handler": nesta API cada rota Express mapeia 1:1 para um único
// handler (não há múltiplos handlers concorrendo pela mesma rota), e o único endpoint com
// lógica de negócio de fato (/graphql) já tem sua própria granularidade por operação via
// `graphql_requests_total{operation=...}` — duplicar isso aqui como "handler" só repetiria
// a label `route` sem agregar nenhuma informação nova.
//
// Labels deliberadamente de baixa cardinalidade: `route` é o path registrado no Express
// (não a URL crua, que poderia conter IDs/query strings), nunca algo vindo do cliente
// como userId/email/token.
export const httpRequestsTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total de requisições HTTP recebidas pela API',
  labelNames: ['method', 'route', 'status_code'] as const,
  registers: [metricsRegistry],
});

export const httpRequestDurationSeconds = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duração das requisições HTTP em segundos',
  labelNames: ['method', 'route', 'status_code'] as const,
  buckets: [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [metricsRegistry],
});

// Métrica dedicada de erro (além de poder derivar de http_requests_total{status_code=~"5.."}
// via PromQL): facilita alertas/painéis que só olham "taxa de erro" sem precisar de regex de
// status code, e separa 4xx (erro do cliente) de 5xx (erro do servidor) via `error_class`.
export const httpRequestErrorsTotal = new Counter({
  name: 'http_request_errors_total',
  help: 'Total de requisições HTTP que terminaram com status 4xx ou 5xx',
  labelNames: ['method', 'route', 'status_code', 'error_class'] as const,
  registers: [metricsRegistry],
});

/**
 * Resolve um label de rota de baixa cardinalidade para a requisição atual. Usa a rota
 * registrada no Express (`req.route.path`) quando disponível; senão cai para o path
 * literal só para os endpoints fixos que a API expõe (todos os outros caem em "other",
 * nunca ecoando um path arbitrário vindo do cliente na label).
 */
function resolveRouteLabel(req: Request): string {
  const routePath = req.route?.path;
  if (typeof routePath === 'string') {
    return `${req.baseUrl}${routePath}` || routePath;
  }

  const knownPaths = new Set(['/graphql', '/health', '/ready', '/metrics']);
  return knownPaths.has(req.path) ? req.path : 'other';
}

export function httpMetricsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const endTimer = httpRequestDurationSeconds.startTimer();

  res.on('finish', () => {
    const labels = {
      method: req.method,
      route: resolveRouteLabel(req),
      status_code: String(res.statusCode),
    };

    httpRequestsTotal.inc(labels);
    endTimer(labels);

    if (res.statusCode >= 400) {
      httpRequestErrorsTotal.inc({ ...labels, error_class: res.statusCode >= 500 ? '5xx' : '4xx' });
    }
  });

  next();
}
