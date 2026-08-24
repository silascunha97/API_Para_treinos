import { ProvedorAutenticacao } from '../../../generated/prisma/client';
import { AutenticarComGoogleUseCase } from './AutenticarComGoogleUseCase';
import { IUsuarioRepository, UsuarioEntity } from '../../../domain/repositories/IUsuarioRepository';
import { IContaRepository, ContaEntity } from '../../../domain/repositories/IContaRepository';
import { IRefreshTokenRepository, RefreshTokenEntity } from '../../../domain/repositories/IRefreshTokenRepository';
import { IGoogleAuthProvider } from '../../../domain/providers/IGoogleAuthProvider';
import { ITokenProvider, TokenPayload } from '../../../domain/providers/ITokenProvider';
import { IPasswordHasher } from '../../../domain/providers/IPasswordHasher';
import { Usuario } from '../../../domain/entities/UsuarioEntity';

class InMemoryUsuarioRepository implements IUsuarioRepository {
  public usuarios: Usuario[] = [];

  async create(data: Parameters<IUsuarioRepository['create']>[0]) {
    const usuario = new Usuario({ id: this.usuarios.length + 1, ...data });
    this.usuarios.push(usuario);
    return usuario as unknown as Awaited<ReturnType<IUsuarioRepository['create']>>;
  }

  async findById(id: number): Promise<UsuarioEntity | null> {
    const found = this.usuarios.find((u) => u.id === id);
    return found ? (found as unknown as UsuarioEntity) : null;
  }

  async update(data: { id: number; nome?: string; email?: string; avatarUrl?: string; idPessoa?: number }): Promise<UsuarioEntity> {
    const usuario = this.usuarios.find((u) => u.id === data.id);
    if (!usuario) {
      throw new Error('Usuário não encontrado.');
    }
    Object.assign(usuario, data);
    return usuario as unknown as UsuarioEntity;
  }

  async findByEmail(email: string): Promise<UsuarioEntity | null> {
    const found = this.usuarios.find((u) => u.email === email);
    return found ? (found as unknown as UsuarioEntity) : null;
  }
}

class FakeContaRepository implements IContaRepository {
  public contas: ContaEntity[] = [];

  async findByProviderAccount(
    provedor: ProvedorAutenticacao,
    provedorAccountId: string
  ): Promise<ContaEntity | null> {
    return (
      this.contas.find(
        (c) => c.provedor === provedor && c.provedorAccountId === provedorAccountId
      ) ?? null
    );
  }

  async create(data: {
    idUsuario: number;
    provedor: ProvedorAutenticacao;
    provedorAccountId: string;
  }): Promise<ContaEntity> {
    const conta: ContaEntity = { id: this.contas.length + 1, ...data };
    this.contas.push(conta);
    return conta;
  }
}

class FakePasswordHasher implements IPasswordHasher {
  async hash(password: string): Promise<string> {
    return `hashed_${password}`;
  }
  async compare(password: string, hash: string): Promise<boolean> {
    return hash === `hashed_${password}`;
  }
}

class FakeRefreshTokenRepository implements IRefreshTokenRepository {
  public refreshTokens: RefreshTokenEntity[] = [];

  async create(idUsuario: number, tokenHash: string, expiraEm: Date): Promise<RefreshTokenEntity> {
    const newRefreshToken: RefreshTokenEntity = {
      id: (this.refreshTokens.length + 1).toString(),
      idUsuario,
      tokenHash,
      revogado: false,
      expiraEm,
    };
    this.refreshTokens.push(newRefreshToken);
    return newRefreshToken;
  }

  async revokeByUserId(userId: number): Promise<void> {
    this.refreshTokens = this.refreshTokens.filter((token) => token.idUsuario !== userId);
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshTokenEntity | null> {
    return this.refreshTokens.find((token) => token.tokenHash === tokenHash) ?? null;
  }
}

class FakeGoogleAuthProvider implements IGoogleAuthProvider {
  async verifyIdToken(idToken: string) {
    if (idToken === 'token_google_valido') {
      return {
        googleAccountId: 'google_id_123',
        email: 'augusto.google@teste.com',
        emailVerificado: true,
        nome: 'Augusto Google',
      };
    }
    if (idToken === 'token_email_nao_verificado') {
      return {
        googleAccountId: 'google_id_456',
        email: 'nao.verificado@teste.com',
        emailVerificado: false,
        nome: 'Conta Não Verificada',
      };
    }
    if (idToken === 'token_conta_vinculada_orfa') {
      return {
        googleAccountId: 'google_id_orfa',
        email: 'orfa@teste.com',
        emailVerificado: true,
        nome: 'Conta Órfã',
      };
    }
    if (idToken === 'token_conta_vinculada_existente') {
      return {
        googleAccountId: 'google_id_existente',
        email: 'vinculado@teste.com',
        emailVerificado: true,
        nome: 'Nome Desatualizado no Google',
      };
    }
    throw new Error('Token do Google inválido ou expirado.');
  }
}

class FakeTokenProvider implements ITokenProvider {
  generateAccessToken(payload: TokenPayload): string {
    return `access_token_${payload.sub}`;
  }
  generateRefreshToken(payload: TokenPayload): string {
    return `refresh_token_${payload.sub}`;
  }
  verifyAccessToken(): TokenPayload | null { return null; }
  verifyRefreshToken(): TokenPayload | null { return null; }
}

describe('AutenticarComGoogleUseCase', () => {
  let usuarioRepo: InMemoryUsuarioRepository;
  let contaRepo: FakeContaRepository;
  let refreshTokenRepo: FakeRefreshTokenRepository;
  let googleAuthProvider: FakeGoogleAuthProvider;
  let tokenProvider: FakeTokenProvider;
  let passwordHasher: FakePasswordHasher;
  let useCase: AutenticarComGoogleUseCase;

  beforeEach(() => {
    usuarioRepo = new InMemoryUsuarioRepository();
    contaRepo = new FakeContaRepository();
    refreshTokenRepo = new FakeRefreshTokenRepository();
    googleAuthProvider = new FakeGoogleAuthProvider();
    tokenProvider = new FakeTokenProvider();
    passwordHasher = new FakePasswordHasher();

    useCase = new AutenticarComGoogleUseCase(
      usuarioRepo,
      contaRepo,
      refreshTokenRepo,
      googleAuthProvider,
      tokenProvider,
      passwordHasher
    );
  });

  it('deve criar uma nova conta e autenticar caso o e-mail do Google ainda não exista', async () => {
    const resultado = await useCase.execute('token_google_valido');

    expect(resultado).toHaveProperty('accessToken');
    expect(resultado.usuario.email).toBe('augusto.google@teste.com');
    expect(usuarioRepo.usuarios).toHaveLength(1);
  });

  it('deve autenticar em uma conta existente caso o e-mail do Google já esteja cadastrado', async () => {
    await usuarioRepo.create({
      nome: 'Augusto Google',
      email: 'augusto.google@teste.com',
      senha: '',
      senhaHash: 'GOOGLE_SOCIAL_LOGIN',
    });

    const resultado = await useCase.execute('token_google_valido');

    expect(resultado).toHaveProperty('accessToken');
    expect(usuarioRepo.usuarios).toHaveLength(1); // Não deve criar duplicado
  });

  it('deve lançar exceção se o token fornecido pelo Google for inválido', async () => {
    await expect(useCase.execute('token_invalido')).rejects.toThrow(
      'Token do Google inválido ou expirado.'
    );
  });

  it('deve lançar exceção se o e-mail da conta Google não estiver verificado', async () => {
    await expect(useCase.execute('token_email_nao_verificado')).rejects.toThrow(
      'A conta do Google informada precisa estar com e-mail verificado.'
    );
  });

  it('deve lançar exceção se a conta vinculada apontar para um usuário inexistente', async () => {
    // Simula uma Conta OAuth já vinculada, mas cujo usuário foi removido do sistema
    await contaRepo.create({
      idUsuario: 999,
      provedor: ProvedorAutenticacao.GOOGLE,
      provedorAccountId: 'google_id_orfa',
    });

    await expect(useCase.execute('token_conta_vinculada_orfa')).rejects.toThrow(
      'Usuário associado à conta não foi encontrado.'
    );
  });

  it('deve autenticar reaproveitando o usuário quando a conta Google já estiver vinculada', async () => {
    const usuarioVinculado = await usuarioRepo.create({
      nome: 'Nome Cadastrado no Sistema',
      email: 'vinculado@teste.com',
      senha: '',
      senhaHash: 'GOOGLE_SOCIAL_LOGIN',
    });

    await contaRepo.create({
      idUsuario: usuarioVinculado.id,
      provedor: ProvedorAutenticacao.GOOGLE,
      provedorAccountId: 'google_id_existente',
    });

    const resultado = await useCase.execute('token_conta_vinculada_existente');

    expect(resultado.usuario.id).toBe(usuarioVinculado.id);
    // O nome retornado deve ser o já cadastrado no sistema, não o do Google
    expect(resultado.usuario.nome).toBe('Nome Cadastrado no Sistema');
    expect(usuarioRepo.usuarios).toHaveLength(1); // Não deve criar duplicado
    expect(contaRepo.contas).toHaveLength(1); // Não deve criar novo vínculo
  });
});