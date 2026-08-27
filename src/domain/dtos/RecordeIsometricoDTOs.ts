export interface ProcessarRecordeIsometricoDTO {
  idPessoa: number;
  idExercicio: number;
  tempoSegundos: number;
}

export interface RecordeIsometricoDTO {
  exercicioId: number;
  exercicioNome: string;
  maiorTempoSegundos: number;
  atingidoEm: Date;
}
