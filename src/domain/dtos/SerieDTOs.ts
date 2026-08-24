export interface RegistrarSerieDTO {
  idSessao: number;
  idExercicio: number;
  numeroSerie: number;
  repsRealizadas?: number | null | undefined;
  tempoIsometriaSeg?: number | null | undefined;
  tempoPausaIsometricaSeg?: number | null | undefined;
  cargaAdicional?: number | null | undefined;
  concluido?: boolean | undefined;
}

export interface AtualizarSerieDTO {
  idSerie: number;
  numeroSerie?: number;
  repsRealizadas?: number | null;
  tempoIsometriaSeg?: number | null;
  tempoPausaIsometricaSeg?: number | null;
  cargaAdicional?: number | null;
  concluido?: boolean;
}

export interface SerieResponseDTO {
  idSerie: number;
  idSessao: number;
  idExercicio: number;
  numeroSerie: number;
  repsRealizadas?: number | null;
  tempoIsometriaSeg?: number | null;
  tempoPausaIsometricaSeg?: number | null;
  cargaAdicional?: number | null;
  concluido: boolean;
  
  // Campo computado no DTO
  tipoExecucaoSinalizada: 'DINAMICA' | 'ISOMETRICA' | 'DINAMICA_COM_PAUSA_ISOMETRICA';
}