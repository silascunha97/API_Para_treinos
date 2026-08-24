import { PrismaPessoaRepository } from '../../infrastructure/repositories/PrismaPessoaRepository';
import { PrismaUsuarioRepository } from '../../infrastructure/repositories/PrismaUsuarioRepository';
import { CriarPessoaUseCase } from '../../application/use-cases/pessoa/CriarPessoaUseCase';
import { ObterPessoaPorIdUseCase } from '../../application/use-cases/pessoa/ObterPessoaPorIdUseCase';
import { ObterOuCriarPessoaAtualUseCase } from '../../application/use-cases/pessoa/ObterOuCriarPessoaAtualUseCase';
import { ObterMeuPerfilUseCase } from '../../application/use-cases/pessoa/ObterMeuPerfilUseCase';
import { AtualizarPessoaUseCase } from '../../application/use-cases/pessoa/AtualizarPessoaUseCase';
import { instrumentUseCase } from '../../infrastructure/observability/metrics/useCaseMetrics';

const pessoaRepository = new PrismaPessoaRepository();
const usuarioRepository = new PrismaUsuarioRepository();

export function makeCriarPessoaUseCase(): CriarPessoaUseCase {
  return instrumentUseCase('CriarPessoaUseCase', new CriarPessoaUseCase(pessoaRepository));
}

export function makeObterPessoaPorIdUseCase(): ObterPessoaPorIdUseCase {
  return instrumentUseCase('ObterPessoaPorIdUseCase', new ObterPessoaPorIdUseCase(pessoaRepository));
}

export function makeObterOuCriarPessoaAtualUseCase(): ObterOuCriarPessoaAtualUseCase {
  return instrumentUseCase('ObterOuCriarPessoaAtualUseCase', new ObterOuCriarPessoaAtualUseCase(pessoaRepository, usuarioRepository));
}

export function makeObterMeuPerfilUseCase(): ObterMeuPerfilUseCase {
  return instrumentUseCase('ObterMeuPerfilUseCase', new ObterMeuPerfilUseCase(pessoaRepository, usuarioRepository, makeObterOuCriarPessoaAtualUseCase()));
}

export function makeAtualizarPessoaUseCase(): AtualizarPessoaUseCase {
  return instrumentUseCase('AtualizarPessoaUseCase', new AtualizarPessoaUseCase(pessoaRepository, usuarioRepository, makeObterOuCriarPessoaAtualUseCase()));
}

export function getPessoaRepository(): PrismaPessoaRepository {
  return pessoaRepository;
}
