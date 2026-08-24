import { IPessoaRepository } from '../../../domain/repositories/IPessoaRepository';
import { IUsuarioRepository } from '../../../domain/repositories/IUsuarioRepository';
import { PerfilPessoaDTO } from '../../../domain/dtos/PessoaDTOs';
import { ObterOuCriarPessoaAtualUseCase } from './ObterOuCriarPessoaAtualUseCase';

export interface AtualizarPessoaInputDTO {
  nome?: string;
  email?: string;
  fotoUrl?: string;
  metaSemanalTreinos?: number;
  peso?: number;
  altura?: number;
  taxaMetabolicaBasal?: number;
}

export class AtualizarPessoaUseCase {
  constructor(
    private readonly pessoaRepository: IPessoaRepository,
    private readonly usuarioRepository: IUsuarioRepository,
    private readonly obterOuCriarPessoaAtualUseCase: ObterOuCriarPessoaAtualUseCase
  ) {}

  async execute(idUsuario: number, input: AtualizarPessoaInputDTO): Promise<PerfilPessoaDTO> {
    const pessoaAtual = await this.obterOuCriarPessoaAtualUseCase.execute(idUsuario);
    const idPessoa = pessoaAtual.id!;

    const [usuarioAtualizado, pessoaAtualizada] = await Promise.all([
      this.atualizarDadosDaConta(idUsuario, input),
      this.pessoaRepository.update({
        id: idPessoa,
        ...(input.peso !== undefined ? { peso: input.peso } : {}),
        ...(input.altura !== undefined ? { altura: input.altura } : {}),
        ...(input.taxaMetabolicaBasal !== undefined ? { taxaMetabolicaBasal: input.taxaMetabolicaBasal } : {}),
        ...(input.metaSemanalTreinos !== undefined ? { metaSemanalTreinos: input.metaSemanalTreinos } : {}),
      }),
    ]);

    return {
      id: idPessoa,
      nome: usuarioAtualizado.nome,
      email: usuarioAtualizado.email,
      fotoUrl: usuarioAtualizado.avatarUrl ?? null,
      metaSemanalTreinos: pessoaAtualizada.metaSemanalTreinos,
      peso: pessoaAtualizada.peso,
      altura: pessoaAtualizada.altura,
      taxaMetabolicaBasal: pessoaAtualizada.taxaMetabolicaBasal,
    };
  }

  private async atualizarDadosDaConta(idUsuario: number, input: AtualizarPessoaInputDTO) {
    const temMudancaDeConta = input.nome !== undefined || input.email !== undefined || input.fotoUrl !== undefined;

    if (!temMudancaDeConta) {
      const usuario = await this.usuarioRepository.findById(idUsuario);
      if (!usuario) {
        throw new Error('Usuário autenticado não encontrado.');
      }
      return usuario;
    }

    return this.usuarioRepository.update({
      id: idUsuario,
      ...(input.nome !== undefined ? { nome: input.nome } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.fotoUrl !== undefined ? { avatarUrl: input.fotoUrl } : {}),
    });
  }
}
