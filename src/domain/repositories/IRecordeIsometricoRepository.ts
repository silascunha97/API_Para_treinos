import { IRecordeIsometrico, IRecordeIsometricoComExercicio } from '../entities/RecordeIsometrico';

export interface IRecordeIsometricoRepository {
  findByPessoaEExercicio(idPessoa: number, idExercicio: number): Promise<IRecordeIsometrico | null>;

  // Consolidação via upsert: grava o novo maior tempo (o UseCase já decidiu que ele
  // supera ou inaugura o recorde vigente) atualizando `atingidoEm` para agora.
  upsertMaiorTempo(idPessoa: number, idExercicio: number, maiorTempoSegundos: number): Promise<IRecordeIsometrico>;

  findByPessoa(idPessoa: number): Promise<IRecordeIsometricoComExercicio[]>;
}
