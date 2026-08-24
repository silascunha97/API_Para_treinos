// Moca a biblioteca do RabbitMQ (amqplib). Precisa vir antes do import do
// RabbitMQAdapter: importá-lo já dispara o require('amqplib') internamente,
// então mockChannel/mockConnection têm que existir antes dessa linha.
const mockChannel = {
  assertQueue: jest.fn().mockResolvedValue(true),
  sendToQueue: jest.fn().mockReturnValue(true),
  consume: jest.fn().mockResolvedValue(true),
  ack: jest.fn(),
  nack: jest.fn(),
  close: jest.fn(),
};

const mockConnection = {
  createChannel: jest.fn().mockResolvedValue(mockChannel),
  close: jest.fn(),
};

jest.mock('amqplib', () => ({
  connect: jest.fn().mockResolvedValue(mockConnection),
}));

import amqp from 'amqplib';
import { RabbitMQAdapter } from './RabbitMQAdapter';

describe('RabbitMQAdapter', () => {
  let rabbitAdapter: RabbitMQAdapter;

  beforeEach(() => {
    jest.clearAllMocks();
    rabbitAdapter = new RabbitMQAdapter('amqp://localhost');
  });

  describe('publish', () => {
    it('deve conectar e enviar uma mensagem para a fila informada', async () => {
      const fila = 'treino_finalizado';
      const payload = { idSessao: 1, usuarioId: 10 };

      await rabbitAdapter.publish(fila, payload);

      expect(mockChannel.assertQueue).toHaveBeenCalledWith(fila, { durable: true });
      expect(mockChannel.sendToQueue).toHaveBeenCalledWith(
        fila,
        Buffer.from(JSON.stringify(payload)),
        { persistent: true }
      );
    });
  });

  describe('consume', () => {
    it('deve registrar um consumidor na fila especificada', async () => {
      const fila = 'treino_finalizado';
      const mockCallback = jest.fn();

      await rabbitAdapter.consume(fila, mockCallback);

      expect(mockChannel.assertQueue).toHaveBeenCalledWith(fila, { durable: true });
      expect(mockChannel.consume).toHaveBeenCalledWith(fila, expect.any(Function));
    });

    it('deve ignorar (não fazer nada) quando a mensagem recebida for nula', async () => {
      const fila = 'treino_finalizado';
      await rabbitAdapter.consume(fila, jest.fn());

      const handler = mockChannel.consume.mock.calls[0][1];
      await handler(null);

      expect(mockChannel.ack).not.toHaveBeenCalled();
      expect(mockChannel.nack).not.toHaveBeenCalled();
    });

    it('deve parsear a mensagem, executar o callback e confirmar (ack) em caso de sucesso', async () => {
      const fila = 'treino_finalizado';
      const payload = { idSessao: 1 };
      const callback = jest.fn().mockResolvedValue(undefined);
      await rabbitAdapter.consume(fila, callback);

      const handler = mockChannel.consume.mock.calls[0][1];
      const msg = { content: Buffer.from(JSON.stringify(payload)) };
      await handler(msg);

      expect(callback).toHaveBeenCalledWith(payload);
      expect(mockChannel.ack).toHaveBeenCalledWith(msg);
      expect(mockChannel.nack).not.toHaveBeenCalled();
    });

    it('deve rejeitar (nack) a mensagem quando o callback lançar uma exceção', async () => {
      const fila = 'treino_finalizado';
      const callback = jest.fn().mockRejectedValue(new Error('Falha ao processar'));
      await rabbitAdapter.consume(fila, callback);

      const handler = mockChannel.consume.mock.calls[0][1];
      const msg = { content: Buffer.from(JSON.stringify({ idSessao: 1 })) };
      await handler(msg);

      expect(mockChannel.nack).toHaveBeenCalledWith(msg, false, false);
      expect(mockChannel.ack).not.toHaveBeenCalled();
    });
  });

  describe('conexão', () => {
    it('deve reutilizar o mesmo canal em chamadas subsequentes, sem reconectar', async () => {
      await rabbitAdapter.publish('fila_1', { a: 1 });
      await rabbitAdapter.publish('fila_2', { b: 2 });

      expect(amqp.connect).toHaveBeenCalledTimes(1);
      expect(mockConnection.createChannel).toHaveBeenCalledTimes(1);
    });
  });
});