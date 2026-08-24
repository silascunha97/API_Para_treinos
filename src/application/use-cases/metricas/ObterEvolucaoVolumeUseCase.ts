import { PrismaMetricasRepository } from '../../../infrastructure/repositories/PrismaMetricasRepository';
import { inicioDaSemana, somarDias, calcularVolumeTon } from './dateUtils';

export interface EvolucaoVolumeSemanaDTO {
  semana: string;
  volumeTon: number;
}

const SEMANAS_EXIBIDAS = 8;

export class ObterEvolucaoVolumeUseCase {
  constructor(private readonly metricasRepository: PrismaMetricasRepository) {}

  async execute(idPessoa: number, agora: Date = new Date()): Promise<EvolucaoVolumeSemanaDTO[]> {
    const inicioSemanaAtual = inicioDaSemana(agora);
    const inicioJanela = somarDias(inicioSemanaAtual, -7 * (SEMANAS_EXIBIDAS - 1));

    const sessoes = await this.metricasRepository.obterSessoesFinalizadasDesde(idPessoa, inicioJanela);

    const resultado: EvolucaoVolumeSemanaDTO[] = [];
    for (let i = SEMANAS_EXIBIDAS - 1; i >= 0; i -= 1) {
      const inicioSemana = somarDias(inicioSemanaAtual, -7 * i);
      const fimSemana = somarDias(inicioSemana, 7);
      const seriesDaSemana = sessoes
        .filter((s) => s.dataHoraInicio >= inicioSemana && s.dataHoraInicio < fimSemana)
        .flatMap((s) => s.series);

      resultado.push({
        semana: inicioSemana.toISOString().slice(0, 10),
        volumeTon: Math.round(calcularVolumeTon(seriesDaSemana) * 10) / 10,
      });
    }

    return resultado;
  }
}
