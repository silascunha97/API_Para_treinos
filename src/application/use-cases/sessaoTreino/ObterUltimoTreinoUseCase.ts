import { PrismaMetricasRepository } from '../../../infrastructure/repositories/PrismaMetricasRepository';
import { calcularVolumeTon, formatarTextoRelativo } from '../metricas/dateUtils';

export interface UltimoTreinoDTO {
  id: number;
  titulo: string;
  quando: string;
  duracaoMinutos: number | null;
  volumeTotalTon: number;
}

export class ObterUltimoTreinoUseCase {
  constructor(private readonly metricasRepository: PrismaMetricasRepository) {}

  async execute(idPessoa: number, agora: Date = new Date()): Promise<UltimoTreinoDTO | null> {
    const sessao = await this.metricasRepository.obterUltimaSessaoFinalizada(idPessoa);
    if (!sessao) {
      return null;
    }

    const duracaoMinutos = sessao.dataHoraFim
      ? Math.round((sessao.dataHoraFim.getTime() - sessao.dataHoraInicio.getTime()) / 60000)
      : null;

    return {
      id: sessao.idSessao,
      titulo: sessao.titulo ?? 'Treino livre',
      quando: sessao.dataHoraFim ? formatarTextoRelativo(sessao.dataHoraFim, agora) : '',
      duracaoMinutos,
      volumeTotalTon: Math.round(calcularVolumeTon(sessao.series) * 10) / 10,
    };
  }
}
