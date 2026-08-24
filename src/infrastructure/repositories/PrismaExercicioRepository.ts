import { prisma } from '../database/prisma/prismaClient';
import { IExercicioRepository } from '../../domain/repositories/IExercicioRepository';
import { CreateExercicioDTO, UpdateExercicioDTO, FiltrarExerciciosDTO } from '../../domain/dtos/ExercicioDTOs';
import { IExercicio } from '../../domain/entities/Exercicio';

export interface IHistoricoCargaItem {
  data: Date;
  pesoKg: number | null;
  repeticoes: number | null;
}

export class PrismaExercicioRepository implements IExercicioRepository {

  async findById(idExercicio: number): Promise<IExercicio | null> {
    const exercicio = await prisma.exercicio.findUnique({ where: { idExercicio } });
    return exercicio;
  }

  async findAll(): Promise<IExercicio[]> {
    const exercicios = await prisma.exercicio.findMany({
      orderBy: {
        nomeExercicio: 'asc', // Retorna o catálogo ordenado alfabeticamente
      },
    });

    return exercicios;
  }

  async findFiltrados(filtro: FiltrarExerciciosDTO): Promise<IExercicio[]> {
    const exercicios = await prisma.exercicio.findMany({
      where: {
        ...(filtro.busca ? { nomeExercicio: { contains: filtro.busca, mode: 'insensitive' as const } } : {}),
        ...(filtro.grupoMuscular ? { grupoMuscular: { equals: filtro.grupoMuscular, mode: 'insensitive' as const } } : {}),
      },
      orderBy: { nomeExercicio: 'asc' },
    });

    return exercicios;
  }

  // Melhor marca pessoal (maior carga já registrada) do usuário para este exercício.
  async obterCargaMaximaKg(idExercicio: number, idPessoa: number): Promise<number | null> {
    const melhor = await prisma.series.findFirst({
      where: {
        idExercicio,
        cargaAdicional: { not: null },
        sessao: { idPessoa },
      },
      orderBy: { cargaAdicional: 'desc' },
      select: { cargaAdicional: true },
    });

    return melhor?.cargaAdicional ? Number(melhor.cargaAdicional) : null;
  }

  // Histórico de cargas (uma entrada por série registrada) do usuário para este exercício.
  async obterHistoricoCargas(idExercicio: number, idPessoa: number): Promise<IHistoricoCargaItem[]> {
    const series = await prisma.series.findMany({
      where: { idExercicio, sessao: { idPessoa } },
      orderBy: { sessao: { dataHoraInicio: 'desc' } },
      select: {
        cargaAdicional: true,
        repsRealizadas: true,
        sessao: { select: { dataHoraInicio: true } },
      },
      take: 50,
    });

    return series.map((serie) => ({
      data: serie.sessao.dataHoraInicio,
      pesoKg: serie.cargaAdicional ? Number(serie.cargaAdicional) : null,
      repeticoes: serie.repsRealizadas,
    }));
  }

  async create(data: CreateExercicioDTO): Promise<IExercicio> {
    const novoExercicio = await prisma.exercicio.create({
      data: {
        nomeExercicio: data.nomeExercicio,
        grupoMuscular: data.grupoMuscular ?? null,
        musculosSecundarios: data.musculosSecundarios ?? [],
        permiteCarga: data.permiteCarga ?? true,
      },
    });
    return novoExercicio;
  }

  async update(data: UpdateExercicioDTO): Promise<IExercicio> {
    const { idExercicio, ...updateData } = data;
    const exercicioAtualizado = await prisma.exercicio.update({
      where: { idExercicio },
      data: updateData,
    });
    return exercicioAtualizado;
  }

  async delete(idExercicio: number): Promise<boolean> {
    const result = await prisma.exercicio.delete({
      where: { idExercicio },
    });
    return !!result; // Returns true if deleted, false if not found (Prisma throws error if not found)
  }
}
