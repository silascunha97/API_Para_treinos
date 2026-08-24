import { AuthGuard } from './AuthGuard';
import { ITokenProvider, TokenPayload } from '../../../domain/providers/ITokenProvider';

// Dublê para o provedor de tokens
class FakeTokenProvider implements ITokenProvider {
  generateAccessToken(payload: TokenPayload): string {
    return `access_token_${payload.sub}`;
  }

  generateRefreshToken(payload: TokenPayload): string {
    return `refresh_token_${payload.sub}`;
  }

  verifyAccessToken(token: string): TokenPayload | null {
    if (token === 'token_valido_123') {
      return { sub: 1, email: 'augusto@teste.com' };
    }
    return null; // Simula token inválido ou expirado
  }

  verifyRefreshToken(): TokenPayload | null {
    return null;
  }
}

describe('AuthGuard', () => {
  let tokenProvider: FakeTokenProvider;
  let authGuard: AuthGuard;

  beforeEach(() => {
    tokenProvider = new FakeTokenProvider();
    authGuard = new AuthGuard(tokenProvider);
  });

  // Função auxiliar para simular o contexto HTTP do NestJS/Express
  const createMockContext = (authHeader?: string) => {
    const request: any = {
      headers: {
        authorization: authHeader,
      },
      user: undefined,
    };

    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
      request,
    };
  };

  it('deve permitir o acesso e anexar o usuário à requisição quando o token for válido', async () => {
    const mockContext = createMockContext('Bearer token_valido_123');

    const canActivate = await authGuard.canActivate(mockContext as any);

    expect(canActivate).toBe(true);
    expect(mockContext.request.user).toEqual({
      sub: 1,
      email: 'augusto@teste.com',
    });
  });

  it('deve lançar exceção quando o cabeçalho Authorization não for informado', async () => {
    const mockContext = createMockContext(undefined);

    await expect(authGuard.canActivate(mockContext as any)).rejects.toThrow(
      'Token de acesso não fornecido.'
    );
  });

  it('deve lançar exceção quando o formato do cabeçalho não for Bearer', async () => {
    const mockContext = createMockContext('Basic token_valido_123');

    await expect(authGuard.canActivate(mockContext as any)).rejects.toThrow(
      'Formato do token de autenticação é inválido. Esperado "Bearer <token>".'
    );
  });

  it('deve lançar exceção quando o token for inválido ou estiver expirado', async () => {
    const mockContext = createMockContext('Bearer token_invalido_999');

    await expect(authGuard.canActivate(mockContext as any)).rejects.toThrow(
      'Token de acesso inválido ou expirado.'
    );
  });
});