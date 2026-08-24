import { PrismaExercicioRepository } from '../../../infrastructure/repositories/PrismaExercicioRepository';
import { FiltrarExerciciosDTO } from '../../../domain/dtos/ExercicioDTOs';

export interface ExercicioComCargaDTO {
  idExercicio: number;
  nomeExercicio: string;
  grupoMuscular: string | null;
  musculosSecundarios: string[];
  permiteCarga: boolean;
  tipoExercicio: 'DINAMICO' | 'ISOMETRICO' | 'HIBRIDO';
  cargaMaximaKg: number | null;
}

// Lista o catálogo de exercícios com a melhor marca pessoal (cargaMaximaKg) do
// usuário logado embutida em cada item, como o dashboard de exercícios precisa.
export class ListarExerciciosCatalogoUseCase {
  constructor(private readonly exercicioRepository: PrismaExercicioRepository) {}

  async execute(filtro: FiltrarExerciciosDTO, idPessoa: number | null): Promise<ExercicioComCargaDTO[]> {
    const exercicios = await this.exercicioRepository.findFiltrados(filtro);

    return Promise.all(
      exercicios.map(async (exercicio) => ({
        idExercicio: exercicio.idExercicio!,
        nomeExercicio: exercicio.nomeExercicio,
        grupoMuscular: exercicio.grupoMuscular,
        musculosSecundarios: exercicio.musculosSecundarios ?? [],
        permiteCarga: exercicio.permiteCarga,
        tipoExercicio: exercicio.tipoExercicio,
        cargaMaximaKg: idPessoa
          ? await this.exercicioRepository.obterCargaMaximaKg(exercicio.idExercicio!, idPessoa)
          : null,
      }))
    );
  }
}
