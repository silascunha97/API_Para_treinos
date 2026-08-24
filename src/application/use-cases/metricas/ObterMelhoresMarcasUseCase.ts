import { PrismaMetricasRepository } from '../../../infrastructure/repositories/PrismaMetricasRepository';

export interface MelhorMarcaDTO {
  exercicioId: number;
  exercicioNome: string;
  cargaKg: number;
  repeticoes: number;
  diasAtras: number;
}

const LIMITE_MARCAS = 10;

export class ObterMelhoresMarcasUseCase {
  constructor(private readonly metricasRepository: PrismaMetricasRepository) {}

  async execute(idPessoa: number, agora: Date = new Date()): Promise<MelhorMarcaDTO[]> {
    const marcas = await this.metricasRepository.obterMelhoresMarcas(idPessoa, LIMITE_MARCAS);

    return marcas.map((marca) => ({
      exercicioId: marca.exercicioId,
      exercicioNome: marca.exercicioNome,
      cargaKg: marca.cargaKg,
      repeticoes: marca.repeticoes,
      diasAtras: Math.max(0, Math.floor((agora.getTime() - marca.data.getTime()) / (1000 * 60 * 60 * 24))),
    }));
  }
}
