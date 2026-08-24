import { Counter } from 'prom-client';
import { metricsRegistry } from './registry';
import { logger } from '../logging/logger';

export const uncaughtExceptionsTotal = new Counter({
  name: 'process_uncaught_exceptions_total',
  help: 'Total de uncaughtException capturadas no processo',
  registers: [metricsRegistry],
});

export const unhandledRejectionsTotal = new Counter({
  name: 'process_unhandled_rejections_total',
  help: 'Total de unhandledRejection (promises rejeitadas sem .catch) capturadas no processo',
  registers: [metricsRegistry],
});

/**
 * Registra handlers globais para as duas classes de crash "silencioso" do Node: uma
 * exceção síncrona que escapou de todo try/catch (`uncaughtException`) e uma Promise
 * rejeitada sem `.catch` em nenhum ponto da cadeia (`unhandledRejection`).
 *
 * Sem isso, um `uncaughtException` mata o processo sem log estruturado nenhum (só o stack
 * cru no stderr, sem trace_id/span_id) e um `unhandledRejection` sequer derruba o processo —
 * o bug fica invisível até o efeito colateral aparecer em outro lugar.
 *
 * Chamado uma única vez em src/main/app.ts, no bootstrap.
 */
export function registerProcessErrorHandlers(): void {
  process.on('uncaughtException', (error) => {
    uncaughtExceptionsTotal.inc();
    logger.fatal({ err: error }, 'uncaughtException: erro não tratado, encerrando o processo');

    // Depois de um uncaughtException o estado do processo não é mais confiável (Node
    // recomenda não continuar rodando) — like o resto do bootstrap, mas dando tempo do log
    // acima ser de fato escrito antes de sair.
    process.exitCode = 1;
    setImmediate(() => process.exit(1));
  });

  process.on('unhandledRejection', (reason) => {
    unhandledRejectionsTotal.inc();
    logger.error({ err: reason }, 'unhandledRejection: promise rejeitada sem tratamento');
    // Diferente de uncaughtException, não derruba o processo: unhandledRejection é comum o
    // suficiente em bugs pontuais (ex.: um .catch esquecido numa chamada não crítica) para
    // não justificar tirar a API inteira do ar por isso — só fica visível no log/métrica.
  });
}
