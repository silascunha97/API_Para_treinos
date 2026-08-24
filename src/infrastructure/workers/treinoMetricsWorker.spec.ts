// Moca o RabbitMQAdapter. Precisa vir antes do import de treinoMetricsWorker,
// pois o módulo instancia `new RabbitMQAdapter(...)` no escopo do arquivo
// (efeito colateral disparado no próprio import).
const mockConsume = jest.fn().mockResolvedValue(undefined);

jest.mock('../providers/RabbitMQAdapter', () => ({
  RabbitMQAdapter: jest.fn().mockImplementation(() => ({
    consume: mockConsume,
  })),
}));

import { startTreinoWorkers } from './treinoMetricsWorker';

describe('treinoMetricsWorker', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('deve registrar um consumidor na fila sessao_treino_finalizada', async () => {
    await startTreinoWorkers();

    expect(mockConsume).toHaveBeenCalledWith(
      'sessao_treino_finalizada',
      expect.any(Function),
    );
  });

  it('não deve lançar exceção ao processar uma mensagem válida', async () => {
    await startTreinoWorkers();

    const handler = mockConsume.mock.calls[0][1];
    const payload = {
      idSessao: 1,
      idPessoa: 10,
      finalizadaEm: new Date().toISOString(),
    };

    await expect(handler(payload)).resolves.toBeUndefined();
  });
});
