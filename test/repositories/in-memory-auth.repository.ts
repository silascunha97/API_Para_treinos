import { IAuthRepository} from '../../src/domain/repositories/IAuthRepository';
import { Usuario } from '../../src/domain/entities/UsuarioEntity';

export class InMemoryAuthRepository implements IAuthRepository {
  public items: Usuario[] = [];

  async findByEmail(email: string): Promise<Usuario | null> {
    const usuario = this.items.find((item) => item.email === email);
    return usuario ?? null;
  }

  async findById(id: number): Promise<Usuario | null> {
    const usuario = this.items.find((item) => item.id === id);
    return usuario ?? null;
  }

  async create(data: Omit<Usuario, 'id' | 'criadoEm' | 'atualizadoEm'>): Promise<Usuario> {
    const novoUsuario = new Usuario({
      id: this.items.length + 1,
      nome: data.nome,
      email: data.email,
      senhaHash: data.senhaHash,
      refreshTokenHash: data.refreshTokenHash,
    });

    this.items.push(novoUsuario);
    return novoUsuario;
  }
}