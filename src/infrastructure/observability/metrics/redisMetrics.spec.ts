import { instrumentRedisOperation, redisErrorsTotal, redisOperationsTotal } from './redisMetrics';

describe('instrumentRedisOperation', () => {
  beforeEach(() => {
    redisOperationsTotal.reset();
    redisErrorsTotal.reset();
  });

  it('não altera o retorno da operação em caso de sucesso', async () => {
    const resultado = await instrumentRedisOperation('get', async () => 'valor');

    expect(resultado).toBe('valor');
  });

  it('incrementa redis_operations_total{operation} em caso de sucesso', async () => {
    await instrumentRedisOperation('set', async () => undefined);

    const valor = await redisOperationsTotal.get();
    const amostra = valor.values.find((v) => v.labels.operation === 'set');

    expect(amostra?.value).toBe(1);
  });

  it('relança o erro original e incrementa redis_errors_total quando a operação falha', async () => {
    await expect(
      instrumentRedisOperation('del', async () => {
        throw new Error('ECONNREFUSED');
      })
    ).rejects.toThrow('ECONNREFUSED');

    const valor = await redisErrorsTotal.get();
    const amostra = valor.values.find((v) => v.labels.operation === 'del');

    expect(amostra?.value).toBe(1);
  });
});
