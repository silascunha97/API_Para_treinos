import 'dotenv/config';
// Precisa ser importado antes de qualquer módulo instrumentado (http/express/graphql/
// amqplib/@prisma/client) ser exigido por outro arquivo — ver o comentário em
// observability/tracing/instrumentation.ts.
import '../infrastructure/observability/tracing/instrumentation';

import { createGraphQLServer } from '../presentation/graphql/server';
import { shutdownTracing } from '../infrastructure/observability/tracing/instrumentation';
import { prisma } from '../lib/prisma';
import { logger } from '../infrastructure/observability/logging/logger';
import { registerProcessErrorHandlers } from '../infrastructure/observability/metrics/processErrors';
import { startTreinoWorkers } from '../infrastructure/workers/treinoMetricsWorker';

async function bootstrap() {
  registerProcessErrorHandlers();

  const PORT = process.env.PORT || 4000;
  const { httpServer } = await createGraphQLServer();

  httpServer.listen(PORT, () => {
    logger.info(`🚀 Servidor GraphQL rodando em http://localhost:${PORT}/graphql`);
  });

  // Consumidor RabbitMQ da fila "sessao_treino_finalizada" (ver
  // FinalizarSessaoTreinoUseCase, que publica nela). Isolado num try/catch: uma falha ao
  // conectar no RabbitMQ no boot não pode derrubar a API GraphQL inteira — a fila é uma
  // dependência assíncrona best-effort, não crítica para servir requisições HTTP/GraphQL.
  try {
    await startTreinoWorkers();
  } catch (error) {
    logger.error({ err: error }, 'Não foi possível iniciar o consumidor RabbitMQ; a API continua no ar sem ele');
  }

  // Encerramento gracioso: para de aceitar novas conexões, fecha a conexão com o banco e dá
  // flush nos spans de tracing pendentes antes do processo morrer, em vez de matar tudo na
  // marra e perder telemetria/deixar conexões penduradas.
  const shutdown = async (signal: string) => {
    logger.info(`Recebido ${signal}, encerrando graciosamente...`);

    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    await prisma.$disconnect();
    await shutdownTracing();

    process.exit(0);
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Erro ao iniciar o servidor:', err);
  process.exit(1);
});
