import amqp, {
  Channel,
  ChannelModel,
  ConsumeMessage,
} from 'amqplib';

import { IMessageQueueProvider } from '../../domain/providers/IMessageQueueProvider';
import { logger } from '../observability/logging/logger';
import {
  rabbitmqErrorsTotal,
  rabbitmqMessagesConsumedTotal,
  rabbitmqMessagesPublishedTotal,
  rabbitmqProcessingDurationSeconds,
} from '../observability/metrics/rabbitmqMetrics';

export class RabbitMQAdapter implements IMessageQueueProvider {
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;

  constructor(private readonly uri: string) {}

  private async connect(): Promise<Channel> {
    if (this.channel) {
      return this.channel;
    }

    const connection = await amqp.connect(this.uri);

    this.connection = connection;
    this.channel = await connection.createChannel();

    return this.channel;
  }

  async publish(
    queue: string,
    message: unknown,
  ): Promise<void> {
    try {
      const channel = await this.connect();

      await channel.assertQueue(queue, {
        durable: true,
      });

      const buffer = Buffer.from(
        JSON.stringify(message),
      );

      // Não precisa propagar o trace context manualmente nos headers aqui: o
      // AmqplibInstrumentation (ver observability/tracing/instrumentation.ts) intercepta
      // channel.sendToQueue/publish e injeta o contexto ativo automaticamente.
      channel.sendToQueue(queue, buffer, {
        persistent: true,
      });

      rabbitmqMessagesPublishedTotal.inc({ queue, status: 'success' });
    } catch (error) {
      rabbitmqMessagesPublishedTotal.inc({ queue, status: 'error' });
      rabbitmqErrorsTotal.inc({ queue, stage: 'publish' });
      throw error;
    }
  }

  async consume(
    queue: string,
    callback: (message: unknown) => Promise<void>,
  ): Promise<void> {
    const channel = await this.connect();

    await channel.assertQueue(queue, {
      durable: true,
    });

    await channel.consume(
      queue,
      async (msg: ConsumeMessage | null) => {
        if (!msg) {
          return;
        }

        // AmqplibInstrumentation já extrai o trace context dos headers da mensagem e
        // ativa um span filho do mesmo trace que publicou a mensagem em volta deste
        // callback — o processamento abaixo herda o traceId automaticamente.
        const endTimer = rabbitmqProcessingDurationSeconds.startTimer({ queue });

        try {
          const content = JSON.parse(
            msg.content.toString(),
          );

          await callback(content);

          channel.ack(msg);
          rabbitmqMessagesConsumedTotal.inc({ queue, status: 'success' });
        } catch (error) {
          logger.error({ err: error, queue }, 'Erro ao processar mensagem da fila RabbitMQ');

          rabbitmqMessagesConsumedTotal.inc({ queue, status: 'error' });
          rabbitmqErrorsTotal.inc({ queue, stage: 'consume' });

          channel.nack(msg, false, false);
        } finally {
          endTimer();
        }
      },
    );
  }
}
