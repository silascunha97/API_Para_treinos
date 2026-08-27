import { prisma } from '../database/prisma/prismaClient';
import { IRecordeIsometricoRepository } from '../../domain/repositories/IRecordeIsometricoRepository';
import { IRecordeIsometrico, IRecordeIsometricoComExercicio } from '../../domain/entities/RecordeIsometrico';
import { RecordeIsometrico as PrismaRecordeIsometrico } from '../../generated/prisma/client';

export class PrismaRecordeIsometricoRepository implements IRecordeIsometricoRepository {
  async findByPessoaEExercicio(idPessoa: number, idExercicio: number): Promise<IRecordeIsometrico | null> {
    const recorde = await prisma.recordeIsometrico.findUnique({
      where: { idPessoa_idExercicio: { idPessoa, idExercicio } },
    });

    return recorde ? this.paraEntidade(recorde) : null;
  }

  async upsertMaiorTempo(idPessoa: number, idExercicio: number, maiorTempoSegundos: number): Promise<IRecordeIsometrico> {
    const recorde = await prisma.recordeIsometrico.upsert({
      where: { idPessoa_idExercicio: { idPessoa, idExercicio } },
      create: { idPessoa, idExercicio, maiorTempoSegundos },
      update: { maiorTempoSegundos, atingidoEm: new Date() },
    });

    return this.paraEntidade(recorde);
  }

  async findByPessoa(idPessoa: number): Promise<IRecordeIsometricoComExercicio[]> {
    const recordes = await prisma.recordeIsometrico.findMany({
      where: { idPessoa },
      orderBy: { atingidoEm: 'desc' },
      include: { exercicio: { select: { nomeExercicio: true } } },
    });

    return recordes.map((recorde) => ({
      ...this.paraEntidade(recorde),
      exercicioNome: recorde.exercicio.nomeExercicio,
    }));
  }

  private paraEntidade(recorde: PrismaRecordeIsometrico): IRecordeIsometrico {
    return {
      idRecorde: recorde.idRecorde,
      idPessoa: recorde.idPessoa,
      idExercicio: recorde.idExercicio,
      maiorTempoSegundos: recorde.maiorTempoSegundos,
      atingidoEm: recorde.atingidoEm,
    };
  }
}
