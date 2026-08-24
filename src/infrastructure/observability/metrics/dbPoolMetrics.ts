import { Gauge } from 'prom-client';
import type { Pool } from 'pg';
import { metricsRegistry } from './registry';

// Prisma 7 com driver adapter (@prisma/adapter-pg) não expõe uma API `$metrics` própria
// para o pool de conexões — a feature preview "metrics" do Prisma historicamente só existia
// para o caminho do motor de query em Rust, não para o caminho de driver adapters usado aqui
// (confirmado: o client gerado não tem `$metrics` em seu type). A alternativa oficialmente
// suportada é ler as estatísticas do próprio `pg.Pool` por baixo do adapter — é exatamente
// o que este módulo faz, usando os campos padrão do pacote `pg` (totalCount/idleCount/
// waitingCount), sem inventar nenhuma API do Prisma que não existe.
//
// Isso responde diretamente ao cenário "Connection pool exhausted": waiting > 0 de forma
// sustentada é o sinal de pool saturado.

let pool: Pool | undefined;

export function registerPrismaPool(pgPool: Pool): void {
  pool = pgPool;
}

// eslint-disable-next-line no-new
new Gauge({
  name: 'db_pool_connections_total',
  help: 'Total de conexões (em uso + ociosas) no pool do PostgreSQL',
  registers: [metricsRegistry],
  collect() {
    if (pool) this.set(pool.totalCount);
  },
});

// eslint-disable-next-line no-new
new Gauge({
  name: 'db_pool_connections_idle',
  help: 'Conexões ociosas no pool do PostgreSQL',
  registers: [metricsRegistry],
  collect() {
    if (pool) this.set(pool.idleCount);
  },
});

// eslint-disable-next-line no-new
new Gauge({
  name: 'db_pool_connections_waiting',
  help: 'Requisições aguardando uma conexão livre no pool (sinal de pool saturado quando > 0 de forma sustentada)',
  registers: [metricsRegistry],
  collect() {
    if (pool) this.set(pool.waitingCount);
  },
});
