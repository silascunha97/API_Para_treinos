import { Request, Response } from 'express';
import { prisma } from '../../database/prisma/prismaClient';
import { logger } from '../logging/logger';

const READINESS_TIMEOUT_MS = 2000;

// Por quanto tempo o resultado do último check de prontidão é reaproveitado antes de checar
// o banco de novo. Sem isso, um cliente (ou orquestrador) batendo em /ready em loop durante
// uma indisponibilidade real do Postgres viraria uma avalanche extra de conexões contra um
// banco que já está sofrendo — o próprio health check passaria a agravar o problema que
// deveria só reportar.
const READINESS_CACHE_TTL_MS = 2000;

let cachedReadiness: { isReady: boolean; expiresAt: number } | undefined;

/** Só para testes: limpa o cache de readiness entre cenários. */
export function resetReadinessCacheForTests(): void {
  cachedReadiness = undefined;
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timeoutHandle: NodeJS.Timeout;

  const timeout = new Promise<never>((_, reject) => {
    timeoutHandle = setTimeout(() => reject(new Error('timeout')), timeoutMs);
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timeoutHandle!);
  }
}

async function checkDatabaseIsReady(): Promise<boolean> {
  const now = Date.now();
  if (cachedReadiness && cachedReadiness.expiresAt > now) {
    return cachedReadiness.isReady;
  }

  let isReady: boolean;
  try {
    await withTimeout(prisma.$queryRaw`SELECT 1`, READINESS_TIMEOUT_MS);
    isReady = true;
  } catch (error) {
    logger.error({ err: error }, 'Readiness check falhou: banco de dados indisponível');
    isReady = false;
  }

  cachedReadiness = { isReady, expiresAt: now + READINESS_CACHE_TTL_MS };
  return isReady;
}

/**
 * Liveness: só confirma que o processo Node está de pé e respondendo. Não faz nenhuma
 * chamada a dependência externa (banco, cache, fila) — um orquestrador (ex.: Kubernetes)
 * usaria isso para decidir se reinicia o container, e checar dependências aqui poderia
 * causar reinícios em cascata quando só o Postgres está lento, não a própria API.
 */
export function livenessHandler(_req: Request, res: Response): void {
  res.status(200).json({ status: 'ok' });
}

/**
 * Readiness: confirma que a API consegue de fato atender requisições agora, checando a
 * dependência crítica (PostgreSQL) com uma query mínima, timeout curto e um cache de
 * poucos segundos (ver READINESS_CACHE_TTL_MS) para não transformar uma indisponibilidade
 * real do banco em uma avalanche de novas conexões via o próprio health check.
 *
 * Redis e RabbitMQ não entram aqui de propósito: CachedExercicioRepository já degrada de
 * forma transparente para o Prisma quando o Redis falha (best-effort), então a API continua
 * "pronta" mesmo com o cache fora do ar — exigir Redis aqui derrubaria a readiness por uma
 * dependência não crítica.
 */
export async function readinessHandler(_req: Request, res: Response): Promise<void> {
  const isReady = await checkDatabaseIsReady();

  if (isReady) {
    res.status(200).json({ status: 'ready' });
  } else {
    res.status(503).json({ status: 'not-ready', reason: 'database' });
  }
}
