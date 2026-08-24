import { FinalizarSessaoTreinoUseCase } from './FinalizarSessaoTreinoUseCase';
import { ISessaoTreinoRepository } from '../../../domain/shared/repositories/ISessaoTreinoRepository';
import { ISerieRepository } from '../../../domain/shared/repositories/ISerieRepository';
import { IMessageQueueProvider } from '../../../domain/providers/IMessageQueueProvider';
import { ISessaoTreino } from '../../../domain/entities/SessaoTreino';
import { ISerie } from '../../../domain/entities/Serie';
import { IniciarSessaoTreinoDTO, FinalizarSessaoTreinoDTO } from '../../../domain/dtos/SessaoTreinoDTOs';
import { RegistrarSerieDTO, AtualizarSerieDTO } from '../../../domain/dtos/SerieDTOs';
import { IPaginatedResult, IPaginationParams } from '../../../domain/shared/types/Pagination';
import { IQueryOptions } from '../../../domain/shared/types/QueryOptions';

class InMemorySessaoTreinoRepository implements ISessaoTreinoRepository {
  public sessoes: ISessaoTreino[] = [];

  async findById(idSessao: number): Promise<ISessaoTreino | null> {
    return this.sessoes.find((s) => s.idSessao === idSessao) ?? null;
  }

  async findAll(): Promise<ISessaoTreino[]> {
    return this.sessoes;
  }

  async findPaginated(
    _params: IPaginationParams,
    _options?: IQueryOptions<ISessaoTreino>
  ): Promise<IPaginatedResult<ISessaoTreino>> {
    throw new Error('Method not implemented.');
  }

  async findByPessoaId(idPessoa: number): Promise<ISessaoTreino[]> {
    return this.sessoes.filter((s) => s.idPessoa === idPessoa);
  }

  async buscarSessaoAtiva(idPessoa: number): Promise<ISessaoTreino | null> {
    return this.sessoes.find((s) => s.idPessoa === idPessoa && !s.dataHoraFim) ?? null;
  }

  async create(data: IniciarSessaoTreinoDTO): Promise<ISessaoTreino> {
    const sessao: ISessaoTreino = {
      idSessao: this.sessoes.length + 1,
      idPessoa: data.idPessoa,
      dataHoraInicio: data.dataHoraInicio ?? new Date(),
      dataHoraFim: null,
      observacoes: data.observacoes ?? null,
    };
    this.sessoes.push(sessao);
    return sessao;
  }

  async update(data: FinalizarSessaoTreinoDTO): Promise<ISessaoTreino> {
    const index = this.sessoes.findIndex((s) => s.idSessao === data.idSessao);
    if (index === -1) {
      throw new Error(`Sessão ${data.idSessao} não encontrada.`);
    }
    const atualizada: ISessaoTreino = {
      ...this.sessoes[index]!,
      dataHoraFim: data.dataHoraFim ?? new Date(),
      observacoes: data.observacoes ?? this.sessoes[index]!.observacoes,
    };
    this.sessoes[index] = atualizada;
    return atualizada;
  }

  async delete(idSessao: number): Promise<boolean> {
    const tamanhoInicial = this.sessoes.length;
    this.sessoes = this.sessoes.filter((s) => s.idSessao !== idSessao);
    return this.sessoes.length < tamanhoInicial;
  }
}

class InMemorySerieRepository implements ISerieRepository {
  public series: ISerie[] = [];

  async findById(idSerie: number): Promise<ISerie | null> {
    return this.series.find((s) => s.idSerie === idSerie) ?? null;
  }

  async findAll(): Promise<ISerie[]> {
    return this.series;
  }

  async findPaginated(
    _params: IPaginationParams,
    _options?: IQueryOptions<ISerie>
  ): Promise<IPaginatedResult<ISerie>> {
    throw new Error('Method not implemented.');
  }

  async findBySessaoId(idSessao: number): Promise<ISerie[]> {
    return this.series.filter((s) => s.idSessao === idSessao);
  }

  async obterVolumeTotalSessao(idSessao: number): Promise<number> {
    return this.series
      .filter((s) => s.idSessao === idSessao)
      .reduce((total, s) => total + (s.repsRealizadas ?? 0) * (s.cargaAdicional ?? 0), 0);
  }

  async create(data: RegistrarSerieDTO): Promise<ISerie> {
    const serie: ISerie = {
      idSerie: this.series.length + 1,
      idSessao: data.idSessao,
      idExercicio: data.idExercicio,
      numeroSerie: data.numeroSerie,
      repsRealizadas: data.repsRealizadas ?? null,
      tempoIsometriaSeg: data.tempoIsometriaSeg ?? null,
      tempoPausaIsometricaSeg: data.tempoPausaIsometricaSeg ?? null,
      cargaAdicional: data.cargaAdicional ?? null,
      concluido: data.concluido ?? true,
    };
    this.series.push(serie);
    return serie;
  }

  async update(data: AtualizarSerieDTO): Promise<ISerie> {
    const index = this.series.findIndex((s) => s.idSerie === data.idSerie);
    if (index === -1) {
      throw new Error(`Série ${data.idSerie} não encontrada.`);
    }
    const atualizada: ISerie = { ...this.series[index]!, ...data };
    this.series[index] = atualizada;
    return atualizada;
  }

  async delete(idSerie: number): Promise<boolean> {
    const tamanhoInicial = this.series.length;
    this.series = this.series.filter((s) => s.idSerie !== idSerie);
    return this.series.length < tamanhoInicial;
  }
}

class FakeMessageQueueProvider implements IMessageQueueProvider {
  public mensagensPublicadas: { queue: string; message: unknown }[] = [];

  async publish(queue: string, message: unknown): Promise<void> {
    this.mensagensPublicadas.push({ queue, message });
  }

  async consume(): Promise<void> {
    throw new Error('Method not implemented.');
  }
}

describe('FinalizarSessaoTreinoUseCase', () => {
  let sessaoTreinoRepository: InMemorySessaoTreinoRepository;
  let seriesRepository: InMemorySerieRepository;
  let queueProvider: FakeMessageQueueProvider;
  let useCase: FinalizarSessaoTreinoUseCase;

  beforeEach(() => {
    sessaoTreinoRepository = new InMemorySessaoTreinoRepository();
    seriesRepository = new InMemorySerieRepository();
    queueProvider = new FakeMessageQueueProvider();
    useCase = new FinalizarSessaoTreinoUseCase(sessaoTreinoRepository, seriesRepository, queueProvider);
  });

  it('deve finalizar a sessão, registrar dataHoraFim e publicar o evento na fila', async () => {
    const sessao = await sessaoTreinoRepository.create({ idPessoa: 1 });
    await seriesRepository.create({ idSessao: sessao.idSessao!, idExercicio: 1, numeroSerie: 1, repsRealizadas: 10 });
    await seriesRepository.create({ idSessao: sessao.idSessao!, idExercicio: 1, numeroSerie: 2, repsRealizadas: 8 });

    const resultado = await useCase.execute(sessao.idSessao!, 1);

    expect(resultado.dataHoraFim).not.toBeNull();
    expect(queueProvider.mensagensPublicadas).toHaveLength(1);
    expect(queueProvider.mensagensPublicadas[0]!.queue).toBe('sessao_treino_finalizada');
    expect(queueProvider.mensagensPublicadas[0]!.message).toMatchObject({
      idSessao: sessao.idSessao,
      idPessoa: 1,
      totalSeries: 2,
    });
  });

  it('deve lançar exceção se a sessão não existir', async () => {
    await expect(useCase.execute(999, 1)).rejects.toThrow(
      'Sessão de treino não encontrada ou não pertence ao usuário.'
    );
  });

  it('deve lançar exceção se a sessão pertencer a outra pessoa', async () => {
    const sessao = await sessaoTreinoRepository.create({ idPessoa: 1 });

    await expect(useCase.execute(sessao.idSessao!, 2)).rejects.toThrow(
      'Sessão de treino não encontrada ou não pertence ao usuário.'
    );
  });
});
