import { ObterUsuarioLogadoUseCase } from './ObterUsuarioLogadoUseCase';
import { IUsuarioRepository, UsuarioEntity } from '../../../domain/repositories/IUsuarioRepository';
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

describe('ObterUsuarioLogadoUseCase', () => {
  let usuarioRepo: InMemoryUsuarioRepository;
  let useCase: ObterUsuarioLogadoUseCase;

  beforeEach(() => {
    usuarioRepo = new InMemoryUsuarioRepository();
    useCase = new ObterUsuarioLogadoUseCase(usuarioRepo);
  });

  it('deve retornar os dados do usuário autenticado quando o ID for válido', async () => {
    const usuarioCriado = await usuarioRepo.create({
      nome: 'Augusto Silva',
      email: 'augusto@teste.com',
      senha: 'any_password', // Adicionado para satisfazer o tipo CriarContaDTO
      senhaHash: 'hashed_123456',
    });

    const resultado = await useCase.execute(usuarioCriado.id!);

    expect(resultado).toBeDefined();
    expect(resultado!.email).toBe('augusto@teste.com');
  });

  it('deve lançar exceção quando o usuário não for encontrado', async () => {
    await expect(useCase.execute(999)).rejects.toThrow('Usuário não encontrado.');
  });
});