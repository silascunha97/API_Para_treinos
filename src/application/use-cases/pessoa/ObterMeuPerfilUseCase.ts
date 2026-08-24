import { IPessoaRepository } from '../../../domain/repositories/IPessoaRepository';
import { IUsuarioRepository } from '../../../domain/repositories/IUsuarioRepository';
import { PerfilPessoaDTO } from '../../../domain/dtos/PessoaDTOs';
import { ObterOuCriarPessoaAtualUseCase } from './ObterOuCriarPessoaAtualUseCase';

export class ObterMeuPerfilUseCase {
  constructor(
    private readonly pessoaRepository: IPessoaRepository,
    private readonly usuarioRepository: IUsuarioRepository,
    private readonly obterOuCriarPessoaAtualUseCase: ObterOuCriarPessoaAtualUseCase
  ) {}

  async execute(idUsuario: number): Promise<PerfilPessoaDTO> {
    const [usuario, pessoa] = await Promise.all([
      this.usuarioRepository.findById(idUsuario),
      this.obterOuCriarPessoaAtualUseCase.execute(idUsuario),
    ]);

    if (!usuario) {
      throw new Error('Usuário autenticado não encontrado.');
    }

    return {
      id: pessoa.id!,
      nome: usuario.nome,
      email: usuario.email,
      fotoUrl: usuario.avatarUrl ?? null,
      metaSemanalTreinos: pessoa.metaSemanalTreinos,
      peso: pessoa.peso,
      altura: pessoa.altura,
      taxaMetabolicaBasal: pessoa.taxaMetabolicaBasal,
    };
  }
}
