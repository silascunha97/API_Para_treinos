import { IPessoaRepository } from '../../../domain/repositories/IPessoaRepository';
import { IUsuarioRepository } from '../../../domain/repositories/IUsuarioRepository';
import { Pessoa } from '../../../domain/entities/Pessoa';

// A conta (Usuario) pode existir sem um perfil físico (Pessoa) vinculado ainda
// (ex: usuário acabou de se cadastrar). Como o app trata "perfil" e "conta" como
// uma coisa só na UI, este use-case garante que sempre exista uma Pessoa para
// o usuário logado, criando uma vazia na primeira vez que for necessária.
export class ObterOuCriarPessoaAtualUseCase {
  constructor(
    private readonly pessoaRepository: IPessoaRepository,
    private readonly usuarioRepository: IUsuarioRepository
  ) {}

  async execute(idUsuario: number): Promise<Pessoa> {
    const usuario = await this.usuarioRepository.findById(idUsuario);
    if (!usuario) {
      throw new Error('Usuário autenticado não encontrado.');
    }

    if (usuario.idPessoa) {
      const pessoaExistente = await this.pessoaRepository.findById(usuario.idPessoa);
      if (pessoaExistente) {
        return pessoaExistente;
      }
    }

    const novaPessoa = await this.pessoaRepository.create({});
    if (novaPessoa.id === undefined) {
      throw new Error('Falha ao criar o perfil da pessoa.');
    }
    await this.usuarioRepository.update({ id: usuario.id, idPessoa: novaPessoa.id });

    return novaPessoa;
  }
}
