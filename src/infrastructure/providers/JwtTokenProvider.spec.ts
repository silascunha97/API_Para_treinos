import { JwtAdapter } from './JwtAdapter';
import { TokenPayload } from '../../domain/providers/ITokenProvider';

describe('JwtAdapter (Infra Implementation)', () => {
  const accessSecret = 'segredo_acesso_para_testes';
  const refreshSecret = 'segredo_refresh_para_testes';
  let tokenProvider: JwtAdapter;

  beforeEach(() => {
    // Usamos '1s' para expirar rapidamente e testar a verificação de tokens expirados
    tokenProvider = new JwtAdapter(accessSecret, refreshSecret, '1s', '1s');
  });

  it('deve gerar um accessToken JWT assinado e conseguir decodificar o payload', () => {
    const payload: TokenPayload = { sub: 1, email: 'augusto@teste.com' };
    
    const token = tokenProvider.generateAccessToken(payload);
    expect(typeof token).toBe('string');

    const decoded = tokenProvider.verifyAccessToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.sub).toBe(payload.sub);
    expect(decoded?.email).toBe(payload.email);
  });

  it('deve retornar null para um accessToken inválido ou expirado', async () => {
    const payload: TokenPayload = { sub: 2, email: 'expirado@teste.com' };
    const token = tokenProvider.generateAccessToken(payload);

    // Espera o token expirar
    await new Promise(resolve => setTimeout(resolve, 1100));

    const decoded = tokenProvider.verifyAccessToken(token);
    expect(decoded).toBeNull();
  });

  it('deve gerar um refreshToken JWT assinado e conseguir decodificar o payload', () => {
    const payload: TokenPayload = { sub: 3, email: 'refresh@teste.com' };
    
    const token = tokenProvider.generateRefreshToken(payload);
    expect(typeof token).toBe('string');

    const decoded = tokenProvider.verifyRefreshToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.sub).toBe(payload.sub);
    expect(decoded?.email).toBe(payload.email);
  });

  it('deve retornar null para um refreshToken inválido ou expirado', async () => {
    const payload: TokenPayload = { sub: 4, email: 'refresh_expirado@teste.com' };
    const token = tokenProvider.generateRefreshToken(payload);

    await new Promise(resolve => setTimeout(resolve, 1100));

    const decoded = tokenProvider.verifyRefreshToken(token);
    expect(decoded).toBeNull();
  });

  it('deve gerar tokens válidos usando os prazos de expiração padrão quando não informados', () => {
    // Não passa o 3º/4º argumento: exercita os defaults ('15m'/'7d') do construtor
    const tokenProviderComDefaults = new JwtAdapter(accessSecret, refreshSecret);
    const payload: TokenPayload = { sub: 5, email: 'defaults@teste.com' };

    const accessToken = tokenProviderComDefaults.generateAccessToken(payload);
    const refreshToken = tokenProviderComDefaults.generateRefreshToken(payload);

    expect(tokenProviderComDefaults.verifyAccessToken(accessToken)?.sub).toBe(payload.sub);
    expect(tokenProviderComDefaults.verifyRefreshToken(refreshToken)?.sub).toBe(payload.sub);
  });

  it('deve gerar tokens sem expiração quando os prazos forem explicitamente vazios', () => {
    // Passar string vazia (e não undefined) evita o default do construtor e
    // exercita o ramo "falsy" do `if (this.accessExpiresIn)`. O tipo público
    // (SignOptions['expiresIn']) não aceita '', mas o construtor não valida
    // isso em runtime, então o cast é só para satisfazer o compilador aqui.
    const tokenProviderSemExpiracao = new JwtAdapter(
      accessSecret,
      refreshSecret,
      '' as unknown as undefined,
      '' as unknown as undefined
    );
    const payload: TokenPayload = { sub: 6, email: 'sememexpiracao@teste.com' };

    const accessToken = tokenProviderSemExpiracao.generateAccessToken(payload);
    const refreshToken = tokenProviderSemExpiracao.generateRefreshToken(payload);

    expect(tokenProviderSemExpiracao.verifyAccessToken(accessToken)?.sub).toBe(payload.sub);
    expect(tokenProviderSemExpiracao.verifyRefreshToken(refreshToken)?.sub).toBe(payload.sub);
  });
});