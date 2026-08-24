export interface TreinoResponseDTO {
  id: number;
  idPessoa: number;
  titulo: string;
  diaSemana: number | null;
  ativo: boolean;
  exercicios: { idExercicio: number; nomeExercicio: string }[];
}