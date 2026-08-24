import { PrismaMetricasRepository } from '../../../infrastructure/repositories/PrismaMetricasRepository';
import { IPessoaRepository } from '../../../domain/repositories/IPessoaRepository';
import { inicioDaSemana, somarDias, calcularVolumeTon } from '../metricas/dateUtils';

export interface SuaSemanaDTO {
  treinosRealizados: number;
  treinosMeta: number;
  volumeSemanalTon: number;
  variacaoVolumePercentual: number;
  frequenciaPercentual: number;
  seriesSemana: number;
}

export class ObterSuaSemanaUseCase {
  constructor(
    private readonly metricasRepository: PrismaMetricasRepository,
    private readonly pessoaRepository: IPessoaRepository
  ) {}

  async execute(idPessoa: number, agora: Date = new Date()): Promise<SuaSemanaDTO> {
    const inicioSemanaAtual = inicioDaSemana(agora);
    const inicioSemanaAnterior = somarDias(inicioSemanaAtual, -7);

    const [sessoes, pessoa] = await Promise.all([
      this.metricasRepository.obterSessoesFinalizadasDesde(idPessoa, inicioSemanaAnterior),
      this.pessoaRepository.findById(idPessoa),
    ]);

    const sessoesSemanaAtual = sessoes.filter((s) => s.dataHoraInicio >= inicioSemanaAtual);
    const sessoesSemanaAnterior = sessoes.filter(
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

    const treinosMeta = pessoa?.metaSemanalTreinos ?? 3;
    const treinosRealizados = sessoesSemanaAtual.length;

    return {
      treinosRealizados,
      treinosMeta,
      volumeSemanalTon: Math.round(volumeSemanalTon * 10) / 10,
      variacaoVolumePercentual: Math.round(variacaoVolumePercentual * 10) / 10,
      frequenciaPercentual: treinosMeta > 0 ? Math.round((treinosRealizados / treinosMeta) * 100) : 0,
      seriesSemana: sessoesSemanaAtual.flatMap((s) => s.series).length,
    };
  }
}
