import { PrismaMetricasRepository } from '../../infrastructure/repositories/PrismaMetricasRepository';
import { PrismaRecordeIsometricoRepository } from '../../infrastructure/repositories/PrismaRecordeIsometricoRepository';
import { PrismaExercicioRepository } from '../../infrastructure/repositories/PrismaExercicioRepository';
import { ObterMetricasResumoUseCase } from '../../application/use-cases/metricas/ObterMetricasResumoUseCase';
import { ObterEvolucaoVolumeUseCase } from '../../application/use-cases/metricas/ObterEvolucaoVolumeUseCase';
import { ObterMelhoresMarcasUseCase } from '../../application/use-cases/metricas/ObterMelhoresMarcasUseCase';
import { ProcessarRecordeIsometricoUseCase } from '../../application/use-cases/metricas/ProcessarRecordeIsometricoUseCase';
import { ObterRecordesIsometricosUseCase } from '../../application/use-cases/metricas/ObterRecordesIsometricosUseCase';
import { instrumentUseCase } from '../../infrastructure/observability/metrics/useCaseMetrics';

const metricasRepository = new PrismaMetricasRepository();
const recordeIsometricoRepository = new PrismaRecordeIsometricoRepository();
const exercicioRepository = new PrismaExercicioRepository();

export function makeObterMetricasResumoUseCase(): ObterMetricasResumoUseCase {
  return instrumentUseCase('ObterMetricasResumoUseCase', new ObterMetricasResumoUseCase(metricasRepository));
}

export function makeObterEvolucaoVolumeUseCase(): ObterEvolucaoVolumeUseCase {
  return instrumentUseCase('ObterEvolucaoVolumeUseCase', new ObterEvolucaoVolumeUseCase(metricasRepository));
}

export function makeObterMelhoresMarcasUseCase(): ObterMelhoresMarcasUseCase {
  return instrumentUseCase('ObterMelhoresMarcasUseCase', new ObterMelhoresMarcasUseCase(metricasRepository));
}

export function makeProcessarRecordeIsometricoUseCase(): ProcessarRecordeIsometricoUseCase {
  return instrumentUseCase(
    'ProcessarRecordeIsometricoUseCase',
    new ProcessarRecordeIsometricoUseCase(recordeIsometricoRepository, exercicioRepository)
  );
}

export function makeObterRecordesIsometricosUseCase(): ObterRecordesIsometricosUseCase {
  return instrumentUseCase('ObterRecordesIsometricosUseCase', new ObterRecordesIsometricosUseCase(recordeIsometricoRepository));
}
