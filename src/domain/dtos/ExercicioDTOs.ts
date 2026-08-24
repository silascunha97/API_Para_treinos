export interface CreateExercicioDTO {
  nomeExercicio: string;
  grupoMuscular?: string | undefined;
  musculosSecundarios?: string[] | undefined;
  permiteCarga?: boolean | undefined;
}

export interface UpdateExercicioDTO {
  idExercicio: number;
  nomeExercicio?: string;
  grupoMuscular?: string;
  musculosSecundarios?: string[];
  permiteCarga?: boolean;
}

export interface FiltrarExerciciosDTO {
  busca?: string | undefined;
  grupoMuscular?: string | undefined;
}
