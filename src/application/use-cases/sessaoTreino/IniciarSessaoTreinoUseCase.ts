import { ISessaoTreinoRepository } from '../../../domain/shared/repositories/ISessaoTreinoRepository';
import { ISessaoTreino } from '../../../domain/entities/SessaoTreino';

export class IniciarSessaoTreinoUseCase {
  constructor(private readonly sessaoTreinoRepository: ISessaoTreinoRepository) {}

  async execute(idPessoa: number, idTreino: number | null): Promise<ISessaoTreino> {
    const sessaoAtiva = await this.sessaoTreinoRepository.buscarSessaoAtiva(idPessoa);
    if (sessaoAtiva) {
      return sessaoAtiva;
    }

    return this.sessaoTreinoRepository.create({
      idPessoa,
      idTreino,
      dataHoraInicio: new Date(),
    });
  }
}
