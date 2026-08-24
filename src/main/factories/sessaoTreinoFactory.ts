import { PrismaSessaoTreinoRepository } from '../../infrastructure/repositories/PrismaSessaoTreinoRepository';
import { PrismaSerieRepository } from '../../infrastructure/repositories/PrismaSerieRepository';
import { PrismaTreinoRepository } from '../../infrastructure/repositories/PrismaTreinoRepository';
import { PrismaPessoaRepository } from '../../infrastructure/repositories/PrismaPessoaRepository';
import { PrismaMetricasRepository } from '../../infrastructure/repositories/PrismaMetricasRepository';
import { RabbitMQAdapter } from '../../infrastructure/providers/RabbitMQAdapter';
import { IniciarSessaoTreinoUseCase } from '../../application/use-cases/sessaoTreino/IniciarSessaoTreinoUseCase';
import { FinalizarSessaoTreinoUseCase } from '../../application/use-cases/exercicio/FinalizarSessaoTreinoUseCase';
import { ObterTreinoHojeUseCase } from '../../application/use-cases/sessaoTreino/ObterTreinoHojeUseCase';
import { ObterSuaSemanaUseCase } from '../../application/use-cases/sessaoTreino/ObterSuaSemanaUseCase';
import { ObterUltimoTreinoUseCase } from '../../application/use-cases/sessaoTreino/ObterUltimoTreinoUseCase';
import { RegistrarSerieUseCase } from '../../application/use-cases/exercicio/RegistrarSerieUseCase';
import { instrumentUseCase } from '../../infrastructure/observability/metrics/useCaseMetrics';

const sessaoTreinoRepository = new PrismaSessaoTreinoRepository();
const serieRepository = new PrismaSerieRepository();
const treinoRepository = new PrismaTreinoRepository();
const pessoaRepository = new PrismaPessoaRepository();
const metricasRepository = new PrismaMetricasRepository();
const queueProvider = new RabbitMQAdapter(process.env.RABBITMQ_URI || 'amqp://guest:guest@localhost:5672');

export function makeIniciarSessaoTreinoUseCase(): IniciarSessaoTreinoUseCase {
  return instrumentUseCase('IniciarSessaoTreinoUseCase', new IniciarSessaoTreinoUseCase(sessaoTreinoRepository));
}

export function makeFinalizarSessaoTreinoUseCase(): FinalizarSessaoTreinoUseCase {
  return instrumentUseCase('FinalizarSessaoTreinoUseCase', new FinalizarSessaoTreinoUseCase(sessaoTreinoRepository, serieRepository, queueProvider));
}

export function makeObterTreinoHojeUseCase(): ObterTreinoHojeUseCase {
  return instrumentUseCase('ObterTreinoHojeUseCase', new ObterTreinoHojeUseCase(treinoRepository));
}

export function makeObterSuaSemanaUseCase(): ObterSuaSemanaUseCase {
  return instrumentUseCase('ObterSuaSemanaUseCase', new ObterSuaSemanaUseCase(metricasRepository, pessoaRepository));
}

export function makeObterUltimoTreinoUseCase(): ObterUltimoTreinoUseCase {
  return instrumentUseCase('ObterUltimoTreinoUseCase', new ObterUltimoTreinoUseCase(metricasRepository));
}

export function makeRegistrarSerieUseCase(): RegistrarSerieUseCase {
  return instrumentUseCase('RegistrarSerieUseCase', new RegistrarSerieUseCase(serieRepository));
}

export function getSerieRepository(): PrismaSerieRepository {
  return serieRepository;
}

export function getSessaoTreinoRepository(): PrismaSessaoTreinoRepository {
  return sessaoTreinoRepository;
}
