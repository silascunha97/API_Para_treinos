import { AutenticarComSenhaUseCase } from './AutenticarComSenhaUseCase';
import { IUsuarioRepository, UsuarioEntity } from '../../../domain/repositories/IUsuarioRepository';
import { IRefreshTokenRepository, RefreshTokenEntity } from '../../../domain/repositories/IRefreshTokenRepository';
import { IPasswordHasher } from '../../../domain/providers/IPasswordHasher';
import { ITokenProvider, TokenPayload } from '../../../domain/providers/ITokenProvider';

class InMemoryUsuarioRepository implements IUsuarioRepository {
  public usuarios: UsuarioEntity[] = [];

  async create(data: any) {
    const usuario = {
      id: this.usuarios.length + 1,
      nome: data.nome,
      email: data.email,
      // Espelha o PrismaUsuarioRepository: a coluna 'senha' armazena o hash,
      // nunca a senha em texto puro recebida em data.senha.
      senha: data.senhaHash,
      senhaHash: data.senhaHash,
      idPessoa: data.idPessoa || null,
    };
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

class FakePasswordHasher implements IPasswordHasher {
  async hash(plain: string) {
    return `hashed_${plain}`;
  }
  async compare(plain: string, hashed: string) {
    return `hashed_${plain}` === hashed;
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

describe('AutenticarComSenhaUseCase', () => {
  let usuarioRepo: InMemoryUsuarioRepository;
  let refreshTokenRepo: FakeRefreshTokenRepository;
  let passwordHasher: FakePasswordHasher;
  let tokenProvider: FakeTokenProvider;
  let useCase: AutenticarComSenhaUseCase;

  beforeEach(() => {
    usuarioRepo = new InMemoryUsuarioRepository();
    refreshTokenRepo = new FakeRefreshTokenRepository();
    passwordHasher = new FakePasswordHasher();
    tokenProvider = new FakeTokenProvider();

    useCase = new AutenticarComSenhaUseCase(
      usuarioRepo,
      refreshTokenRepo,
      passwordHasher,
      tokenProvider
    );
  });

  it('deve autenticar o usuário e retornar tokens quando as credenciais forem válidas', async () => {
    await usuarioRepo.create({
      nome: 'Augusto',
      email: 'augusto@teste.com',
      senha: 'SenhaSegura123',
      senhaHash: 'hashed_SenhaSegura123',
    });

    const resultado = await useCase.execute({
      email: 'augusto@teste.com',
      senha: 'SenhaSegura123',
    });

    expect(resultado).toHaveProperty('accessToken');
    expect(resultado).toHaveProperty('refreshToken');
    expect(resultado.usuario.email).toBe('augusto@teste.com');
  });

  it('deve lançar exceção se o e-mail não estiver cadastrado', async () => {
    await expect(
      useCase.execute({
        email: 'inexistente@teste.com',
        senha: 'SenhaSegura123',
      })
    ).rejects.toThrow('Credenciais inválidas.');
  });

  it('deve lançar exceção se a senha estiver incorreta', async () => {
    await usuarioRepo.create({
      nome: 'Augusto',
      email: 'augusto@teste.com',
      senha: 'SenhaSegura123',
      senhaHash: 'hashed_SenhaSegura123',
    });

    await expect(
      useCase.execute({
        email: 'augusto@teste.com',
        senha: 'SenhaErrada123',
      })
    ).rejects.toThrow('Credenciais inválidas.');
  });

  it('deve lançar exceção se a conta tiver sido criada via login social (sem senha)', async () => {
    // Simula uma conta criada via Google: nem 'senha' nem 'senhaHash' são
    // preenchidos, então o fake repository (que espelha o Prisma armazenando
    // sempre o hash na coluna 'senha') resulta num usuário com senha vazia.
    await usuarioRepo.create({
      nome: 'Augusto Google',
      email: 'augusto.social@teste.com',
      senha: '',
      senhaHash: '',
    });

    await expect(
      useCase.execute({
        email: 'augusto.social@teste.com',
        senha: 'QualquerSenha123',
      })
    ).rejects.toThrow('Esta conta foi criada via login social. Utilize o login do Google.');
  });
});