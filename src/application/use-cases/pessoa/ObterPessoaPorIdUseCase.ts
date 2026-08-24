import { IPessoaRepository } from '../../../domain/repositories/IPessoaRepository';
import { Pessoa } from '../../../domain/entities/Pessoa';

export class ObterPessoaPorIdUseCase {
  constructor(private pessoaRepository: IPessoaRepository) {}

  async execute(id: number): Promise<Pessoa | null> {
    return await this.pessoaRepository.findById(id);
  }
}
