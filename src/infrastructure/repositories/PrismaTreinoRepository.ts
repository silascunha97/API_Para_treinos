import { prisma } from '../database/prisma/prismaClient';
import { ITreinoRepository } from '../../domain/repositories/ITreinoRepository';
import { TreinoResponseDTO } from '../../domain/dtos/TreinoDTOs';

export class PrismaTreinoRepository implements ITreinoRepository {
  async buscarPorDiaSemana(idPessoa: number, diaSemana: number): Promise<TreinoResponseDTO | null> {
    const treino = await prisma.treino.findFirst({
      where: { idPessoa, diaSemana, ativo: true },
      include: {
        itens: {
          orderBy: { ordem: 'asc' },
          include: { exercicio: true },
        },
      },
    });

    if (!treino) {
      return null;
    }

    return {
      id: treino.id,
      idPessoa: treino.idPessoa,
      titulo: treino.titulo,
      diaSemana: treino.diaSemana,
      ativo: treino.ativo,
      exercicios: treino.itens.map((item) => ({
        idExercicio: item.exercicio.idExercicio,
        nomeExercicio: item.exercicio.nomeExercicio,
      })),
    };
  }
}