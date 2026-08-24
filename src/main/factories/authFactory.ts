import { PrismaUsuarioRepository } from '../../infrastructure/repositories/PrismaUsuarioRepository';
import { PrismaRefreshTokenRepository } from '../../infrastructure/repositories/PrismaRefreshTokenRepository';
import { BcryptAdapter } from '../../infrastructure/providers/BcryptAdapter';
import { JwtAdapter } from '../../infrastructure/providers/JwtAdapter';
import { CriarContaUseCase } from '../../application/use-cases/auth/CriarContaUseCase';
import { AutenticarComSenhaUseCase } from '../../application/use-cases/auth/AutenticarComSenhaUseCase';
import { AutenticarComGoogleUseCase } from '../../application/use-cases/auth/AutenticarComGoogleUseCase';
import { ObterUsuarioLogadoUseCase } from '../../application/use-cases/auth/ObterUsuarioLogadoUseCase';
import { PrismaContaRepository } from '../../infrastructure/repositories/PrismaContaRepository';
import { GoogleAuthAdapter } from '../../infrastructure/repositories/GoogleAuthAdapter';
import { instrumentUseCase } from '../../infrastructure/observability/metrics/useCaseMetrics';



// Instâncias reutilizáveis de infraestrutura
const usuarioRepository = new PrismaUsuarioRepository();
const refreshTokenRepository = new PrismaRefreshTokenRepository();
const passwordHasher = new BcryptAdapter(10);
const contaRepository = new PrismaContaRepository();
const googleAuthProvider = new GoogleAuthAdapter(process.env.GOOGLE_CLIENT_ID || '');

// Instância única do JwtAdapter: precisa ser compartilhada entre quem assina os tokens
// (use cases abaixo) e quem os verifica (buildGraphQLContext), senão tokens assinados
// aqui deixam de validar em outro lugar que use um fallback de secret diferente.
export const jwtAdapter = new JwtAdapter(
  process.env.JWT_ACCESS_SECRET || 'access_secret_key_default',
  process.env.JWT_REFRESH_SECRET || 'refresh_secret_key_default',
  '15m',
  '7d'
);

export function makeCriarContaUseCase(): CriarContaUseCase {
  return instrumentUseCase('CriarContaUseCase', new CriarContaUseCase(
    usuarioRepository,
    refreshTokenRepository,
    passwordHasher,
    jwtAdapter
  ));
}

export function makeAutenticarComSenhaUseCase(): AutenticarComSenhaUseCase {
  return instrumentUseCase('AutenticarComSenhaUseCase', new AutenticarComSenhaUseCase(
    usuarioRepository,
    refreshTokenRepository,
    passwordHasher,
    jwtAdapter
  ));
}

export function makeAutenticarComGoogleUseCase(): AutenticarComGoogleUseCase {
  return instrumentUseCase('AutenticarComGoogleUseCase', new AutenticarComGoogleUseCase(
    usuarioRepository,
    contaRepository,
    refreshTokenRepository,
    googleAuthProvider,
    jwtAdapter,
    passwordHasher
  ));
}

export function makeObterUsuarioLogadoUseCase(): ObterUsuarioLogadoUseCase {
  return instrumentUseCase('ObterUsuarioLogadoUseCase', new ObterUsuarioLogadoUseCase(usuarioRepository));
}