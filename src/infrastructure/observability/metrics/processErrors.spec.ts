import {
  registerProcessErrorHandlers,
  uncaughtExceptionsTotal,
  unhandledRejectionsTotal,
} from './processErrors';

describe('registerProcessErrorHandlers', () => {
  let exitSpy: jest.SpyInstance;

  beforeEach(() => {
    uncaughtExceptionsTotal.reset();
    unhandledRejectionsTotal.reset();
    // uncaughtException de verdade encerraria o processo (e o worker do Jest com ele) —
    // aqui só queremos confirmar que o handler tenta sair, sem matar o teste.
    exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => undefined as never);
    registerProcessErrorHandlers();
  });

  afterEach(() => {
    process.removeAllListeners('uncaughtException');
    process.removeAllListeners('unhandledRejection');
    exitSpy.mockRestore();
  });

  it('incrementa process_uncaught_exceptions_total e tenta encerrar o processo', async () => {
    process.emit('uncaughtException', new Error('boom'));

    // O exit real é agendado via setImmediate para dar tempo do log ser escrito antes.
    await new Promise((resolve) => setImmediate(resolve));

    const valor = await uncaughtExceptionsTotal.get();
    expect(valor.values[0]?.value).toBe(1);
    expect(exitSpy).toHaveBeenCalledWith(1);
  });

  it('incrementa process_unhandled_rejections_total sem encerrar o processo', async () => {
    process.emit('unhandledRejection', new Error('promise rejeitada'), Promise.resolve());

    const valor = await unhandledRejectionsTotal.get();
    expect(valor.values[0]?.value).toBe(1);
    expect(exitSpy).not.toHaveBeenCalled();
  });
});
