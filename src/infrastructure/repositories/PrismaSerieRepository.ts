import { prisma } from '../database/prisma/prismaClient';
import { ISerieRepository } from '../../domain/shared/repositories/ISerieRepository';
import { ISerie } from '../../domain/entities/Serie';
import { RegistrarSerieDTO, AtualizarSerieDTO } from '../../domain/dtos/SerieDTOs';
import { IPaginatedResult, IPaginationParams } from '../../domain/shared/types/Pagination';
import { IQueryOptions } from '../../domain/shared/types/QueryOptions';
import { Series as PrismaSerie } from '../../generated/prisma/client';

export class PrismaSerieRepository implements ISerieRepository {
  async findById(idSerie: number): Promise<ISerie | null> {
    const serie = await prisma.series.findUnique({ where: { idSerie } });
    return serie ? this.paraEntidade(serie) : null;
  }

  async findAll(_options?: IQueryOptions<ISerie>): Promise<ISerie[]> {
    const series = await prisma.series.findMany();
    return series.map((serie) => this.paraEntidade(serie));
  }

  async findPaginated(
    _params: IPaginationParams,
    _options?: IQueryOptions<ISerie>
  ): Promise<IPaginatedResult<ISerie>> {
    throw new Error('Method not implemented.');
  }

  async findBySessaoId(idSessao: number): Promise<ISerie[]> {
    const series = await prisma.series.findMany({
      where: { idSessao },
      orderBy: { numeroSerie: 'asc' },
    });
    return series.map((serie) => this.paraEntidade(serie));
  }

  async obterVolumeTotalSessao(idSessao: number): Promise<number> {
    const series = await prisma.series.findMany({ where: { idSessao } });
    return series.reduce((total, serie) => {
      const carga = serie.cargaAdicional ? Number(serie.cargaAdicional) : 0;
      const reps = serie.repsRealizadas ?? 0;
      return total + carga * reps;
    }, 0);
  }

  async create(data: RegistrarSerieDTO): Promise<ISerie> {
    const serie = await prisma.series.create({
      data: {
        idSessao: data.idSessao,
        idExercicio: data.idExercicio,
        numeroSerie: data.numeroSerie,
        repsRealizadas: data.repsRealizadas ?? null,
        tempoIsometriaSeg: data.tempoIsometriaSeg ?? null,
        cargaAdicional: data.cargaAdicional ?? null,
        concluido: data.concluido ?? true,
      },
    });
    return this.paraEntidade(serie);
  }

  async update(data: AtualizarSerieDTO): Promise<ISerie> {
    const { idSerie, ...resto } = data;
    const serie = await prisma.series.update({
      where: { idSerie },
      data: resto,
    });
    return this.paraEntidade(serie);
  }

  async delete(idSerie: number): Promise<boolean> {
    const resultado = await prisma.series.deleteMany({ where: { idSerie } });
    return resultado.count > 0;
  }

  private paraEntidade(serie: PrismaSerie): ISerie {
    return {
      idSerie: serie.idSerie,
      idSessao: serie.idSessao,
      idExercicio: serie.idExercicio,
      numeroSerie: serie.numeroSerie,
      repsRealizadas: serie.repsRealizadas,
      tempoIsometriaSeg: serie.tempoIsometriaSeg,
      cargaAdicional: serie.cargaAdicional ? Number(serie.cargaAdicional) : null,
      concluido: serie.concluido ?? false,
    };
  }
}
