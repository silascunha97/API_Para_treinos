import { prisma } from '../database/prisma/prismaClient';
import { ISessaoTreinoRepository } from '../../domain/shared/repositories/ISessaoTreinoRepository';
import { ISessaoTreino } from '../../domain/entities/SessaoTreino';
import { IniciarSessaoTreinoDTO, FinalizarSessaoTreinoDTO } from '../../domain/dtos/SessaoTreinoDTOs';
import { IPaginatedResult, IPaginationParams } from '../../domain/shared/types/Pagination';
import { IQueryOptions } from '../../domain/shared/types/QueryOptions';
import { SessaoTreino as PrismaSessaoTreino } from '../../generated/prisma/client';

export class PrismaSessaoTreinoRepository implements ISessaoTreinoRepository {
  async findById(idSessao: number): Promise<ISessaoTreino | null> {
    const sessao = await prisma.sessaoTreino.findUnique({ where: { idSessao } });
    return sessao ? this.paraEntidade(sessao) : null;
  }

  async findAll(_options?: IQueryOptions<ISessaoTreino>): Promise<ISessaoTreino[]> {
    const sessoes = await prisma.sessaoTreino.findMany({ orderBy: { dataHoraInicio: 'desc' } });
    return sessoes.map((sessao) => this.paraEntidade(sessao));
  }

  async findPaginated(
    _params: IPaginationParams,
    _options?: IQueryOptions<ISessaoTreino>
  ): Promise<IPaginatedResult<ISessaoTreino>> {
    throw new Error('Method not implemented.');
  }

  async findByPessoaId(idPessoa: number): Promise<ISessaoTreino[]> {
    const sessoes = await prisma.sessaoTreino.findMany({
      where: { idPessoa },
      orderBy: { dataHoraInicio: 'desc' },
    });
    return sessoes.map((sessao) => this.paraEntidade(sessao));
  }

  async buscarSessaoAtiva(idPessoa: number): Promise<ISessaoTreino | null> {
    const sessao = await prisma.sessaoTreino.findFirst({
      where: { idPessoa, dataHoraFim: null },
      orderBy: { dataHoraInicio: 'desc' },
    });
    return sessao ? this.paraEntidade(sessao) : null;
  }

  async create(data: IniciarSessaoTreinoDTO): Promise<ISessaoTreino> {
    const sessao = await prisma.sessaoTreino.create({
      data: {
        idPessoa: data.idPessoa,
        idTreino: data.idTreino ?? null,
        dataHoraInicio: data.dataHoraInicio ?? new Date(),
        observacoes: data.observacoes ?? null,
      },
    });
    return this.paraEntidade(sessao);
  }

  async update(data: FinalizarSessaoTreinoDTO): Promise<ISessaoTreino> {
    const { idSessao, ...resto } = data;
    const sessao = await prisma.sessaoTreino.update({
      where: { idSessao },
      data: resto,
    });
    return this.paraEntidade(sessao);
  }

  async delete(idSessao: number): Promise<boolean> {
    const resultado = await prisma.sessaoTreino.deleteMany({ where: { idSessao } });
    return resultado.count > 0;
  }

  private paraEntidade(sessao: PrismaSessaoTreino): ISessaoTreino {
    return {
      idSessao: sessao.idSessao,
      idPessoa: sessao.idPessoa,
      idTreino: sessao.idTreino,
      dataHoraInicio: sessao.dataHoraInicio,
      dataHoraFim: sessao.dataHoraFim,
      observacoes: sessao.observacoes,
    };
  }
}
