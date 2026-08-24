import { PrismaMetricasRepository } from '../../infrastructure/repositories/PrismaMetricasRepository';
import { ObterMetricasResumoUseCase } from '../../application/use-cases/metricas/ObterMetricasResumoUseCase';
import { ObterEvolucaoVolumeUseCase } from '../../application/use-cases/metricas/ObterEvolucaoVolumeUseCase';
import { ObterMelhoresMarcasUseCase } from '../../application/use-cases/metricas/ObterMelhoresMarcasUseCase';
import { instrumentUseCase } from '../../infrastructure/observability/metrics/useCaseMetrics';

const metricasRepository = new PrismaMetricasRepository();

export function makeObterMetricasResumoUseCase(): ObterMetricasResumoUseCase {
  return instrumentUseCase('ObterMetricasResumoUseCase', new ObterMetricasResumoUseCase(metricasRepository));
}

export function makeObterEvolucaoVolumeUseCase(): ObterEvolucaoVolumeUseCase {
  return instrumentUseCase('ObterEvolucaoVolumeUseCase', new ObterEvolucaoVolumeUseCase(metricasRepository));
}

export function makeObterMelhoresMarcasUseCase(): ObterMelhoresMarcasUseCase {
  return instrumentUseCase('ObterMelhoresMarcasUseCase', new ObterMelhoresMarcasUseCase(metricasRepository));
}
