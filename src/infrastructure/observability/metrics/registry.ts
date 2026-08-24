import { collectDefaultMetrics, Registry } from 'prom-client';

// Registry único e compartilhado por toda a aplicação. Todas as métricas custom
// (http/graphql/use-case/prisma) são registradas aqui, e é este registry que o endpoint
// GET /metrics expõe no formato de texto do Prometheus.
export const metricsRegistry = new Registry();

// Métricas padrão de processo Node.js: CPU, memória (RSS/heap), event loop lag, GC,
// file descriptors, active handles — cobre o painel "Node.js" pedido no Grafana sem
// precisar instrumentar nada manualmente.
//
// Sem prefixo customizado, de propósito: o prom-client já expõe essas métricas com os
// nomes padrão do ecossistema Prometheus/node_exporter (`process_cpu_seconds_total`,
// `process_resident_memory_bytes`, `nodejs_heap_size_used_bytes`,
// `nodejs_eventloop_lag_p99_seconds`, `nodejs_gc_duration_seconds`...) — os mesmos nomes
// que qualquer dashboard/alerta genérico de "Node.js process" já espera, e que permitem
// consultas diretas como `rate(process_cpu_seconds_total[5m]) * 100`.
//
// collectDefaultMetrics usa setInterval internamente (sem unref), então iniciá-lo em todo
// processo que só importa este módulo (a maioria dos testes unitários, via factories ->
// useCaseMetrics -> registry) deixaria os workers do Jest pendurados esperando o timer.
// Por isso só liga de verdade fora do ambiente de teste; a aplicação real (src/main/app.ts)
// sempre passa por aqui fora de "test", então o endpoint /metrics continua completo em dev/produção.
if (process.env.NODE_ENV !== 'test') {
  collectDefaultMetrics({ register: metricsRegistry });
}
