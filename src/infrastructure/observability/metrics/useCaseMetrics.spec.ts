import { instrumentUseCase, useCaseErrorsTotal, useCaseExecutionsTotal } from './useCaseMetrics';

class FakeUseCase {
  async execute(valor: number): Promise<number> {
    return valor * 2;
  }
}

class FakeUseCaseComErro {
  async execute(): Promise<void> {
    throw new Error('falha no use case');
  }
}

describe('instrumentUseCase', () => {
  beforeEach(() => {
    useCaseExecutionsTotal.reset();
    useCaseErrorsTotal.reset();
  });

  it('não altera o retorno de execute() no caminho de sucesso', async () => {
    const useCase = instrumentUseCase('FakeUseCase', new FakeUseCase());

    const resultado = await useCase.execute(21);

    expect(resultado).toBe(42);
  });

  it('incrementa use_case_executions_total{status="success"} em caso de sucesso', async () => {
    const useCase = instrumentUseCase('FakeUseCase', new FakeUseCase());

    await useCase.execute(1);

    const valor = await useCaseExecutionsTotal.get();
    const amostra = valor.values.find(
      (v) => v.labels.use_case === 'FakeUseCase' && v.labels.status === 'success'
    );

    expect(amostra?.value).toBe(1);
  });

  it('relança o erro original e incrementa use_case_errors_total quando execute() falha', async () => {
    const useCase = instrumentUseCase('FakeUseCaseComErro', new FakeUseCaseComErro());

    await expect(useCase.execute()).rejects.toThrow('falha no use case');

    const valor = await useCaseErrorsTotal.get();
    const amostra = valor.values.find((v) => v.labels.use_case === 'FakeUseCaseComErro');

    expect(amostra?.value).toBe(1);
  });

  it('preserva propriedades do Use Case original além de execute()', () => {
    class UseCaseComPropriedade {
      readonly nome = 'algo';
      async execute(): Promise<void> {}
    }

    const useCase = instrumentUseCase('UseCaseComPropriedade', new UseCaseComPropriedade());

    expect(useCase.nome).toBe('algo');
  });
});
