import express from 'express';
import request from 'supertest';
import { registerObservabilityRoutes } from './observabilityRoutes';
import { prisma } from '../../infrastructure/database/prisma/prismaClient';
import { httpRequestsTotal } from '../../infrastructure/observability/metrics/httpMetrics';
import { resetReadinessCacheForTests } from '../../infrastructure/observability/health/health';

jest.mock('../../infrastructure/database/prisma/prismaClient', () => ({
  prisma: {
    $queryRaw: jest.fn(),
  },
}));

function buildApp() {
  const app = express();
  registerObservabilityRoutes(app);
  return app;
}

describe('registerObservabilityRoutes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    httpRequestsTotal.reset();
    // /ready guarda em cache o último resultado por alguns segundos (ver
    // READINESS_CACHE_TTL_MS em health.ts) para não martelar o banco em avalanche — sem
    // resetar isso entre testes, o resultado de um cenário vazaria pro próximo.
    resetReadinessCacheForTests();
  });

  describe('GET /health', () => {
    it('responde 200 sempre, sem checar nenhuma dependência', async () => {
      const response = await request(buildApp()).get('/health');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: 'ok' });
      expect(prisma.$queryRaw).not.toHaveBeenCalled();
    });
  });

  describe('GET /ready', () => {
    it('responde 200 quando o banco de dados responde', async () => {
      (prisma.$queryRaw as jest.Mock).mockResolvedValue([{ '?column?': 1 }]);

      const response = await request(buildApp()).get('/ready');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: 'ready' });
    });

    it('responde 503 quando o banco de dados falha', async () => {
      (prisma.$queryRaw as jest.Mock).mockRejectedValue(new Error('conexão recusada'));

      const response = await request(buildApp()).get('/ready');

      expect(response.status).toBe(503);
      expect(response.body).toEqual({ status: 'not-ready', reason: 'database' });
    });

    it('reaproveita o resultado em cache por um curto período, sem bater no banco de novo', async () => {
      (prisma.$queryRaw as jest.Mock).mockResolvedValue([{ '?column?': 1 }]);
      const app = buildApp();

      await request(app).get('/ready');
      await request(app).get('/ready');
      await request(app).get('/ready');

      // Uma avalanche de checagens de readiness não deve virar uma avalanche de queries
      // contra um banco que já pode estar sob pressão.
      expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    });
  });

  describe('GET /metrics', () => {
    it('expõe métricas no formato de texto do Prometheus', async () => {
      const response = await request(buildApp()).get('/metrics');

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/plain');
      expect(response.text).toContain('http_requests_total');
      expect(response.text).toContain('http_request_duration_seconds');
    });
  });
});
