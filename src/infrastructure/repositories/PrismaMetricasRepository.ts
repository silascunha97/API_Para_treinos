import { prisma } from '../database/prisma/prismaClient';

export interface SessaoComSeries {
  idSessao: number;
  idTreino: number | null;
  dataHoraInicio: Date;
  dataHoraFim: Date | null;
  series: { cargaAdicional: number | null; repsRealizadas: number | null; concluido: boolean | null }[];
}

export interface MelhorMarcaLinha {
  exercicioId: number;
  exercicioNome: string;
  cargaKg: number;
  repeticoes: number;
  data: Date;
}

// Camada de leitura dedicada às agregações de métricas/dashboard. Como são
// consultas somente-leitura e específicas de tela (não CRUD de uma entidade),
// ficam fora do padrão de repositório por entidade usado no resto do projeto.
export class PrismaMetricasRepository {
  async obterSessoesFinalizadasDesde(idPessoa: number, desde: Date): Promise<SessaoComSeries[]> {
    const sessoes = await prisma.sessaoTreino.findMany({
      where: { idPessoa, dataHoraFim: { not: null }, dataHoraInicio: { gte: desde } },
      orderBy: { dataHoraInicio: 'desc' },
      select: {
        idSessao: true,
        idTreino: true,
        dataHoraInicio: true,
        dataHoraFim: true,
        series: { select: { cargaAdicional: true, repsRealizadas: true, concluido: true } },
      },
    });

    return sessoes.map((sessao) => ({
      ...sessao,
      series: sessao.series.map((serie) => ({
        cargaAdicional: serie.cargaAdicional ? Number(serie.cargaAdicional) : null,
        repsRealizadas: serie.repsRealizadas,
        concluido: serie.concluido,
      })),
    }));
  }

  async obterUltimaSessaoFinalizada(idPessoa: number): Promise<(SessaoComSeries & { titulo: string | null }) | null> {
    const sessao = await prisma.sessaoTreino.findFirst({
      where: { idPessoa, dataHoraFim: { not: null } },
      orderBy: { dataHoraFim: 'desc' },
      select: {
        idSessao: true,
        idTreino: true,
        dataHoraInicio: true,
        dataHoraFim: true,
        treino: { select: { titulo: true } },
        series: { select: { cargaAdicional: true, repsRealizadas: true, concluido: true } },
      },
    });

    if (!sessao) {
      return null;
    }

    return {
      idSessao: sessao.idSessao,
      idTreino: sessao.idTreino,
      dataHoraInicio: sessao.dataHoraInicio,
      dataHoraFim: sessao.dataHoraFim,
      titulo: sessao.treino?.titulo ?? null,
      series: sessao.series.map((serie) => ({
        cargaAdicional: serie.cargaAdicional ? Number(serie.cargaAdicional) : null,
        repsRealizadas: serie.repsRealizadas,
        concluido: serie.concluido,
      })),
    };
  }

  async obterMelhoresMarcas(idPessoa: number, limite: number): Promise<MelhorMarcaLinha[]> {
    const series = await prisma.series.findMany({
      where: { cargaAdicional: { not: null }, sessao: { idPessoa } },
      orderBy: [{ cargaAdicional: 'desc' }],
      select: {
        cargaAdicional: true,
        repsRealizadas: true,
        exercicio: { select: { idExercicio: true, nomeExercicio: true } },
        sessao: { select: { dataHoraInicio: true } },
      },
      take: 500, // janela ampla o suficiente para achar o melhor set por exercício sem SQL agregado
    });

    const melhorPorExercicio = new Map<number, MelhorMarcaLinha>();
    for (const serie of series) {
      const idExercicio = serie.exercicio.idExercicio;
      if (melhorPorExercicio.has(idExercicio)) {
        continue; // já veio ordenado por carga desc, o primeiro encontrado é o recorde
      }
      melhorPorExercicio.set(idExercicio, {
        exercicioId: idExercicio,
        exercicioNome: serie.exercicio.nomeExercicio,
        cargaKg: serie.cargaAdicional ? Number(serie.cargaAdicional) : 0,
        repeticoes: serie.repsRealizadas ?? 0,
        data: serie.sessao.dataHoraInicio,
      });
    }

    return Array.from(melhorPorExercicio.values())
      .sort((a, b) => b.data.getTime() - a.data.getTime())
      .slice(0, limite);
  }
}
