import { RabbitMQAdapter } from '../providers/RabbitMQAdapter';
import { logger } from '../observability/logging/logger';

const rabbitMQ = new RabbitMQAdapter(process.env.RABBITMQ_URI || 'amqp://guest:guest@localhost:5672');

interface SessaoTreinoFinalizadaMessage {
  idSessao: number;
  idPessoa: number;
  finalizadaEm: string; // Date is serialized to string by JSON.stringify
}

export async function startTreinoWorkers() {
  logger.info('⚡ [Worker] Registrando consumidor para a fila sessao_treino_finalizada...');

  await rabbitMQ.consume('sessao_treino_finalizada', async (message: unknown) => {
    const data = message as SessaoTreinoFinalizadaMessage;
    logger.info({ idSessao: data.idSessao, idPessoa: data.idPessoa }, '[Worker] Processando métricas da sessão de treino');

    // Aqui entra a lógica pesada de cálculo de volume de treino / estatísticas físicas
    // Por exemplo:
    // const sessao = await sessaoTreinoRepository.findById(data.idSessao);
  });
}