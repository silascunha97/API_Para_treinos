import { RedisAdapter } from './RedisAdapter';

// Moca a biblioteca do Redis (ioredis ou redis) para evitar conexão real
jest.mock('ioredis', () => {
  return jest.fn().mockImplementation(() => ({
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    keys: jest.fn(),
    quit: jest.fn(),
    // RedisAdapter registra listeners de connect/close/error para refletir o estado da
    // conexão em uma métrica (ver observability/metrics/redisMetrics.ts) — o mock do
    // client precisa expor `.on` para o construtor não quebrar.
    on: jest.fn(),
  }));
});

describe('RedisAdapter', () => {
  let redisAdapter: RedisAdapter;
  let redisClientMock: any;

  beforeEach(() => {
    jest.clearAllMocks();
    redisAdapter = new RedisAdapter();
    // Acessa a instância interna mocado do cliente Redis
    redisClientMock = (redisAdapter as any).client || (redisAdapter as any).redis;
  });

  describe('get', () => {
    it('deve retornar o valor armazenado quando a chave existir', async () => {
      const mockData = JSON.stringify({ id: 1, nome: 'Supino Reto' });
      redisClientMock.get.mockResolvedValue(mockData);

      const result = await redisAdapter.get('exercicio:1');

      expect(redisClientMock.get).toHaveBeenCalledWith('exercicio:1');
      // O RedisAdapter desserializa o JSON armazenado antes de retornar
      expect(result).toEqual(JSON.parse(mockData));
    });

    it('deve retornar null quando a chave não for encontrada', async () => {
      redisClientMock.get.mockResolvedValue(null);

      const result = await redisAdapter.get('chave_inexistente');

      expect(result).toBeNull();
    });
  });

  describe('set', () => {
    it('deve salvar uma chave e valor no Redis', async () => {
      redisClientMock.set.mockResolvedValue('OK');

      await redisAdapter.set('exercicio:1', 'dados', 3600);

      // O RedisAdapter serializa o valor com JSON.stringify antes de salvar
      expect(redisClientMock.set).toHaveBeenCalledWith(
        'exercicio:1',
        JSON.stringify('dados'),
        'EX',
        3600
      );
    });

    it('deve usar o TTL padrão de 3600s quando nenhum for informado', async () => {
      redisClientMock.set.mockResolvedValue('OK');

      await redisAdapter.set('exercicio:2', 'dados');

      expect(redisClientMock.set).toHaveBeenCalledWith(
        'exercicio:2',
        JSON.stringify('dados'),
        'EX',
        3600
      );
    });
  });

  describe('del', () => {
    it('deve remover uma chave do cache', async () => {
      redisClientMock.del.mockResolvedValue(1);

      await redisAdapter.del('exercicio:1');

      expect(redisClientMock.del).toHaveBeenCalledWith('exercicio:1');
    });
  });

  describe('delByPrefix', () => {
    it('deve remover todas as chaves que casarem com o prefixo informado', async () => {
      redisClientMock.keys.mockResolvedValue(['treinos:pessoa:1:ativa', 'treinos:pessoa:1:historico']);
      redisClientMock.del.mockResolvedValue(2);

      await redisAdapter.delByPrefix('treinos:pessoa:1:');

      expect(redisClientMock.keys).toHaveBeenCalledWith('treinos:pessoa:1:*');
      expect(redisClientMock.del).toHaveBeenCalledWith(
        'treinos:pessoa:1:ativa',
        'treinos:pessoa:1:historico'
      );
    });

    it('não deve chamar del quando nenhuma chave casar com o prefixo', async () => {
      redisClientMock.keys.mockResolvedValue([]);

      await redisAdapter.delByPrefix('prefixo_sem_chaves:');

      expect(redisClientMock.keys).toHaveBeenCalledWith('prefixo_sem_chaves:*');
      expect(redisClientMock.del).not.toHaveBeenCalled();
    });
  });
});