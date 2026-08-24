import { IUsuarioRepository, UsuarioEntity } from '../../../domain/repositories/IUsuarioRepository';

export class ObterUsuarioLogadoUseCase {
  constructor(private usuarioRepository: IUsuarioRepository) {}

  async execute(id: number) {
    const usuario = await this.usuarioRepository.findById(id);

    if (!usuario) {
      throw new Error('Usuário não encontrado.');
    }

    return usuario;
  }
}
