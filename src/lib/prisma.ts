import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';
import { withPrismaObservability } from '../infrastructure/observability/metrics/prismaMetrics';
import { registerPrismaPool } from '../infrastructure/observability/metrics/dbPoolMetrics';

function createPrismaClient() {
  // Cria o pg.Pool explicitamente (em vez de passar { connectionString } direto pro
  // PrismaPg) só para poder segurar uma referência a ele e expor totalCount/idleCount/
  // waitingCount como métricas (ver dbPoolMetrics.ts) — Prisma 7 com driver adapter não tem
  // uma API `$metrics` própria para o pool. Fora isso, o comportamento é idêntico ao anterior.
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  registerPrismaPool(pool);

  const adapter = new PrismaPg(pool);

  // $extends aplica métricas/log de query lenta (ver prismaMetrics.ts) de forma
  // transparente: todo Prisma*Repository continua chamando prisma.<model>.<action> sem
  // saber que isso existe, porque a extensão preserva a API do client original.
  return new PrismaClient({ adapter }).$extends(withPrismaObservability);
}

// Evita múltiplas instâncias do PrismaClient durante o hot-reload do nodemon/ts-node em desenvolvimento.
declare global {
  // eslint-disable-next-line no-var
  var __prisma: ReturnType<typeof createPrismaClient> | undefined;
}

export const prisma = global.__prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  global.__prisma = prisma;
}
