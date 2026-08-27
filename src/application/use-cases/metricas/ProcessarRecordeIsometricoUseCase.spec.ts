/// <reference types="jest" />
import { ProcessarRecordeIsometricoUseCase } from './ProcessarRecordeIsometricoUseCase';
import { IRecordeIsometricoRepository } from '../../../domain/repositories/IRecordeIsometricoRepository';
import { IExercicioRepository } from '../../../domain/repositories/IExercicioRepository';

describe('ProcessarRecordeIsometricoUseCase (Unit Tests)', () => {
  let sut: ProcessarRecordeIsometricoUseCase;
  let recordeRepositoryMock: jest.Mocked<IRecordeIsometricoRepository>;
  let exercicioRepositoryMock: jest.Mocked<IExercicioRepository>;

  beforeEach(() => {
    recordeRepositoryMock = {
      findByPessoaEExercicio: jest.fn(),
      upsertMaiorTempo: jest.fn(),
      findByPessoa: jest.fn(),
    };

    exercicioRepositoryMock = {
      findById: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<IExercicioRepository>;

    sut = new ProcessarRecordeIsometricoUseCase(recordeRepositoryMock, exercicioRepositoryMock);
  });

  it('deve lançar um erro se o tempo sustentado não for maior que zero', async () => {
    await expect(
      sut.execute({ idPessoa: 1, idExercicio: 10, tempoSegundos: 0 })
    ).rejects.toThrow('O tempo sustentado deve ser maior que zero.');

    expect(exercicioRepositoryMock.findById).not.toHaveBeenCalled();
  });

  it('deve lançar um erro se o exercício não existir', async () => {
    exercicioRepositoryMock.findById.mockResolvedValue(null);

    await expect(
      sut.execute({ idPessoa: 1, idExercicio: 999, tempoSegundos: 30 })
    ).rejects.toThrow('Exercício não encontrado.');
  });

  it('deve lançar um erro se o exercício for puramente dinâmico', async () => {
    exercicioRepositoryMock.findById.mockResolvedValue({
      idExercicio: 10,
      nomeExercicio: 'Supino Reto',
      grupoMuscular: 'Peito',
      permiteCarga: true,
      tipoExercicio: 'DINAMICO',
    } as any);

    await expect(
      sut.execute({ idPessoa: 1, idExercicio: 10, tempoSegundos: 30 })
    ).rejects.toThrow('Este exercício não é isométrico nem híbrido; não é possível registrar recorde de tempo.');

    expect(recordeRepositoryMock.findByPessoaEExercicio).not.toHaveBeenCalled();
  });

  it('deve consolidar o recorde quando ainda não existe nenhum (primeiro registro)', async () => {
    exercicioRepositoryMock.findById.mockResolvedValue({
      idExercicio: 8,
      nomeExercicio: 'Prancha',
      grupoMuscular: 'Core',
      permiteCarga: false,
      tipoExercicio: 'ISOMETRICO',
    } as any);
    recordeRepositoryMock.findByPessoaEExercicio.mockResolvedValue(null);
    recordeRepositoryMock.upsertMaiorTempo.mockResolvedValue({
      idRecorde: 1,
      idPessoa: 1,
      idExercicio: 8,
      maiorTempoSegundos: 45,
      atingidoEm: new Date(),
    });

    const resultado = await sut.execute({ idPessoa: 1, idExercicio: 8, tempoSegundos: 45 });

    expect(recordeRepositoryMock.upsertMaiorTempo).toHaveBeenCalledWith(1, 8, 45);
    expect(resultado?.maiorTempoSegundos).toBe(45);
  });

  it('deve consolidar o recorde quando o novo tempo supera o vigente', async () => {
    exercicioRepositoryMock.findById.mockResolvedValue({
      idExercicio: 8,
      nomeExercicio: 'Prancha',
      grupoMuscular: 'Core',
      permiteCarga: false,
      tipoExercicio: 'HIBRIDO',
    } as any);
    recordeRepositoryMock.findByPessoaEExercicio.mockResolvedValue({
      idRecorde: 1,
      idPessoa: 1,
      idExercicio: 8,
      maiorTempoSegundos: 40,
      atingidoEm: new Date('2026-01-01'),
    });
    recordeRepositoryMock.upsertMaiorTempo.mockResolvedValue({
      idRecorde: 1,
      idPessoa: 1,
      idExercicio: 8,
      maiorTempoSegundos: 50,
      atingidoEm: new Date(),
    });

    const resultado = await sut.execute({ idPessoa: 1, idExercicio: 8, tempoSegundos: 50 });

    expect(recordeRepositoryMock.upsertMaiorTempo).toHaveBeenCalledWith(1, 8, 50);
    expect(resultado?.maiorTempoSegundos).toBe(50);
  });

  it('não deve consolidar (nem chamar upsert) quando o novo tempo não supera o recorde vigente', async () => {
    exercicioRepositoryMock.findById.mockResolvedValue({
      idExercicio: 8,
      nomeExercicio: 'Prancha',
      grupoMuscular: 'Core',
      permiteCarga: false,
      tipoExercicio: 'ISOMETRICO',
    } as any);
    recordeRepositoryMock.findByPessoaEExercicio.mockResolvedValue({
      idRecorde: 1,
      idPessoa: 1,
      idExercicio: 8,
      maiorTempoSegundos: 60,
      atingidoEm: new Date('2026-01-01'),
    });

    const resultado = await sut.execute({ idPessoa: 1, idExercicio: 8, tempoSegundos: 45 });

    expect(recordeRepositoryMock.upsertMaiorTempo).not.toHaveBeenCalled();
    expect(resultado).toBeNull();
  });
});
