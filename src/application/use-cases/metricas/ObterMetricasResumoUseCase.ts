import { PrismaMetricasRepository } from '../../../infrastructure/repositories/PrismaMetricasRepository';
import { inicioDaSemana, somarDias, calcularVolumeTon, formatarTextoRelativo } from './dateUtils';

export interface MetricasResumoDTO {
  volumeSemanalTon: number;
  variacaoVolumePercentual: number;
  frequenciaSemanal: number;
  mediaFrequenciaSemanas: number;
  seriesConcluidas: number;
  ultimoTreinoTexto: string;
}

const SEMANAS_PARA_MEDIA = 8;

export class ObterMetricasResumoUseCase {
  constructor(private readonly metricasRepository: PrismaMetricasRepository) {}

  async execute(idPessoa: number, agora: Date = new Date()): Promise<MetricasResumoDTO> {
    const inicioSemanaAtual = inicioDaSemana(agora);
    const inicioSemanaAnterior = somarDias(inicioSemanaAtual, -7);
    const inicioJanelaMedia = somarDias(inicioSemanaAtual, -7 * (SEMANAS_PARA_MEDIA - 1));

    const [sessoesJanela, ultimaSessao] = await Promise.all([
      this.metricasRepository.obterSessoesFinalizadasDesde(idPessoa, inicioJanelaMedia),
      this.metricasRepository.obterUltimaSessaoFinalizada(idPessoa),
    ]);

    const sessoesSemanaAtual = sessoesJanela.filter((s) => s.dataHoraInicio >= inicioSemanaAtual);
    const sessoesSemanaAnterior = sessoesJanela.filter(
      (s) => s.dataHoraInicio >= inicioSemanaAnterior && s.dataHoraInicio < inicioSemanaAtual
    );

    const volumeSemanalTon = calcularVolumeTon(sessoesSemanaAtual.flatMap((s) => s.series));
    const volumeSemanaAnteriorTon = calcularVolumeTon(sessoesSemanaAnterior.flatMap((s) => s.series));

    const variacaoVolumePercentual =
      volumeSemanaAnteriorTon > 0
        ? ((volumeSemanalTon - volumeSemanaAnteriorTon) / volumeSemanaAnteriorTon) * 100
        : volumeSemanalTon > 0
          ? 100
          : 0;

    const seriesConcluidas = sessoesSemanaAtual
      .flatMap((s) => s.series)
      .filter((serie) => serie.concluido).length;

    const semanasComTreino = new Set(sessoesJanela.map((s) => inicioDaSemana(s.dataHoraInicio).getTime())).size;
    const mediaFrequenciaSemanas = sessoesJanela.length / Math.max(semanasComTreino, 1);

    return {
      volumeSemanalTon: arredondar(volumeSemanalTon),
      variacaoVolumePercentual: arredondar(variacaoVolumePercentual),
      frequenciaSemanal: sessoesSemanaAtual.length,
      mediaFrequenciaSemanas: arredondar(mediaFrequenciaSemanas),
      seriesConcluidas,
      ultimoTreinoTexto: ultimaSessao?.dataHoraFim ? formatarTextoRelativo(ultimaSessao.dataHoraFim, agora) : 'Sem treinos ainda',
    };
  }
}

function arredondar(valor: number): number {
  return Math.round(valor * 10) / 10;
}
