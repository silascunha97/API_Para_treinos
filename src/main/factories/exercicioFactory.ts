import { PrismaExercicioRepository } from '../../infrastructure/repositories/PrismaExercicioRepository';
import { CachedExercicioRepository } from '../../infrastructure/repositories/CachedExercicioRepository';
import { RedisAdapter } from '../../infrastructure/providers/RedisAdapter';
import { ListarExerciciosUseCase } from '../../application/use-cases/exercicio/ListarExerciciosUseCase';
import { CriarExercicioUseCase } from '../../application/use-cases/exercicio/CriarExercicioUseCase';
import { ListarExerciciosCatalogoUseCase } from '../../application/use-cases/exercicio/ListarExerciciosCatalogoUseCase';
import { ObterExercicioPorIdUseCase } from '../../application/use-cases/exercicio/ObterExercicioPorIdUseCase';
import { instrumentUseCase } from '../../infrastructure/observability/metrics/useCaseMetrics';

// Repositórios e Cache
const redisAdapter = new RedisAdapter();
const prismaExercicioRepository = new PrismaExercicioRepository();
const cachedExercicioRepository = new CachedExercicioRepository(
  prismaExercicioRepository,
  redisAdapter
);

// Exports das Factories dos Casos de Uso
export function makeListarExerciciosUseCase(): ListarExerciciosUseCase {
  return instrumentUseCase('ListarExerciciosUseCase', new ListarExerciciosUseCase(cachedExercicioRepository));
}

export function makeCriarExercicioUseCase(): CriarExercicioUseCase {
  return instrumentUseCase('CriarExercicioUseCase', new CriarExercicioUseCase(cachedExercicioRepository));
}

// Leituras filtradas/personalizadas (busca, carga máxima, histórico) usam o
// repositório Prisma diretamente: são específicas do usuário logado, então
// não fazem sentido no cache genérico de catálogo acima.
export function makeListarExerciciosCatalogoUseCase(): ListarExerciciosCatalogoUseCase {
  return instrumentUseCase('ListarExerciciosCatalogoUseCase', new ListarExerciciosCatalogoUseCase(prismaExercicioRepository));
}

export function makeObterExercicioPorIdUseCase(): ObterExercicioPorIdUseCase {
  return instrumentUseCase('ObterExercicioPorIdUseCase', new ObterExercicioPorIdUseCase(prismaExercicioRepository));
}
