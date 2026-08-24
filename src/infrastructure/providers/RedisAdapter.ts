import Redis from 'ioredis';
import { ICacheProvider } from '../../domain/providers/ICacheProvider';
import { instrumentRedisOperation, redisConnectionUp } from '../observability/metrics/redisMetrics';
import { logger } from '../observability/logging/logger';

export class RedisAdapter implements ICacheProvider {
  private client: Redis;

  constructor() {
    this.client = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: Number(process.env.REDIS_PORT) || 6379,
      password: process.env.REDIS_PASSWORD || undefined,
    });

    // Reflete o estado real da conexão TCP em redis_connection_up (ver redisMetrics.ts) —
    // permite distinguir no Grafana "Redis lento" de "Redis fora do ar" sem depender só da
    // taxa de erro das operações.
    this.client.on('connect', () => redisConnectionUp.set(1));
    this.client.on('close', () => redisConnectionUp.set(0));
    this.client.on('error', (error) => {
      redisConnectionUp.set(0);
      logger.warn({ err: error }, 'Erro na conexão com o Redis');
    });
  }

  async get<T>(key: string): Promise<T | null> {
    return instrumentRedisOperation('get', async () => {
      const data = await this.client.get(key);
      if (!data) return null;
      return JSON.parse(data) as T;
    });
  }

  async set(key: string, value: unknown, ttlInSeconds = 3600): Promise<void> {
    return instrumentRedisOperation('set', async () => {
      const serialized = JSON.stringify(value);
      await this.client.set(key, serialized, 'EX', ttlInSeconds);
    });
  }

  async del(key: string): Promise<void> {
    return instrumentRedisOperation('del', async () => {
      await this.client.del(key);
    });
  }

  async delByPrefix(prefix: string): Promise<void> {
    return instrumentRedisOperation('delByPrefix', async () => {
      const keys = await this.client.keys(`${prefix}*`);
      if (keys.length > 0) {
        await this.client.del(...keys);
      }
    });
  }
}
