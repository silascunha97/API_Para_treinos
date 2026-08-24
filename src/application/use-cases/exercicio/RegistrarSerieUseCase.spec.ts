/// <reference types="jest" />
import { RegistrarSerieUseCase } from './RegistrarSerieUseCase';
import { ISerieRepository as ISeriesRepository} from '../../../domain/shared/repositories/ISerieRepository';

describe('RegistrarSerieUseCase (Unit Tests)', () => {
  let sut: RegistrarSerieUseCase; // System Under Test
  let seriesRepositoryMock: jest.Mocked<ISeriesRepository>;

  beforeEach(() => {
    // 1. Criar Mock do Repositório
    seriesRepositoryMock = {
      create: jest.fn(),
      findBySessaoId: jest.fn(),
    } as unknown as jest.Mocked<ISeriesRepository>;

    // 2. Instanciar o Use Case injetando o mock
    sut = new RegistrarSerieUseCase(seriesRepositoryMock);
  });

  it('deve lançar um erro se não houver repetições e nem tempo de isometria', async () => {
    // Act & Assert
    await expect(
      sut.execute({
        idSessao: 1,
        idExercicio: 10,
        numeroSerie: 1,
      })
    ).rejects.toThrow('A série deve conter repetições registradas ou tempo de isometria.');
  });

  it('deve identificar corretamente uma série com pausa isométrica', async () => {
    // Arrange
    const dto = {
      idSessao: 1,
      idExercicio: 5,
      numeroSerie: 1,
      repsRealizadas: 8,
      tempoPausaIsometricaSeg: 3,
      cargaAdicional: 12.5,
    };

    seriesRepositoryMock.create.mockResolvedValue({
      idSerie: 100,
      ...dto,
      concluido: true,
    });

    // Act
    const resultado = await sut.execute(dto);

    // Assert
    expect(resultado.tipoExecucaoSinalizada).toBe('DINAMICA_COM_PAUSA_ISOMETRICA');
    expect(seriesRepositoryMock.create).toHaveBeenCalledTimes(1);
    expect(seriesRepositoryMock.create).toHaveBeenCalledWith({
      idSessao: 1,
      idExercicio: 5,
      numeroSerie: 1,
      repsRealizadas: 8,
      tempoIsometriaSeg: null,
      tempoPausaIsometricaSeg: 3,
      cargaAdicional: 12.5,
      concluido: true,
    });
  });

  it('deve identificar corretamente uma série puramente isométrica (sem repetições)', async () => {
    // Arrange
    const dto = {
      idSessao: 2,
      idExercicio: 8,
      numeroSerie: 1,
      tempoIsometriaSeg: 45,
    };

    seriesRepositoryMock.create.mockResolvedValue({
      idSerie: 200,
      ...dto,
      concluido: true,
    });

    // Act
    const resultado = await sut.execute(dto);

    // Assert
    expect(resultado.tipoExecucaoSinalizada).toBe('ISOMETRICA');
    expect(seriesRepositoryMock.create).toHaveBeenCalledWith({
      idSessao: 2,
      idExercicio: 8,
      numeroSerie: 1,
      repsRealizadas: null,
      tempoIsometriaSeg: 45,
      tempoPausaIsometricaSeg: null,
      cargaAdicional: null,
      concluido: true,
    });
  });

  it('deve identificar corretamente uma série dinâmica simples (repetições, sem pausa isométrica)', async () => {
    // Arrange
    const dto = {
      idSessao: 3,
      idExercicio: 9,
      numeroSerie: 2,
      repsRealizadas: 12,
    };

    seriesRepositoryMock.create.mockResolvedValue({
      idSerie: 300,
      ...dto,
      concluido: true,
    });

    // Act
    const resultado = await sut.execute(dto);

    // Assert
    expect(resultado.tipoExecucaoSinalizada).toBe('DINAMICA');
  });

  it('deve assumir concluido=true quando o repositório não retornar esse campo', async () => {
    const dto = {
      idSessao: 4,
      idExercicio: 10,
      numeroSerie: 1,
      repsRealizadas: 10,
    };

    // Simula um repositório que não devolve o campo `concluido` explicitamente
    seriesRepositoryMock.create.mockResolvedValue({
      idSerie: 400,
      idSessao: dto.idSessao,
      idExercicio: dto.idExercicio,
      numeroSerie: dto.numeroSerie,
      repsRealizadas: dto.repsRealizadas,
    } as any);

    const resultado = await sut.execute(dto);

    expect(resultado.concluido).toBe(true);
  });
});