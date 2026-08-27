import { IRecordeIsometricoRepository } from '../../../domain/repositories/IRecordeIsometricoRepository';
import { RecordeIsometricoDTO } from '../../../domain/dtos/RecordeIsometricoDTOs';

export class ObterRecordesIsometricosUseCase {
  constructor(private readonly recordeRepository: IRecordeIsometricoRepository) {}

  async execute(idPessoa: number): Promise<RecordeIsometricoDTO[]> {
    const recordes = await this.recordeRepository.findByPessoa(idPessoa);

    return recordes.map((recorde) => ({
      exercicioId: recorde.idExercicio,
      exercicioNome: recorde.exercicioNome,
      maiorTempoSegundos: recorde.maiorTempoSegundos,
      atingidoEm: recorde.atingidoEm,
    }));
  }
}
