import { PrismaExercicioRepository, IHistoricoCargaItem } from '../../../infrastructure/repositories/PrismaExercicioRepository';

export interface ExercicioDetalheDTO {
  idExercicio: number;
  nomeExercicio: string;
  grupoMuscular: string | null;
  musculosSecundarios: string[];
  permiteCarga: boolean;
  tipoExercicio: 'DINAMICO' | 'ISOMETRICO' | 'HIBRIDO';
  cargaMaximaKg: number | null;
  historicoCargas: IHistoricoCargaItem[];
}

export class ObterExercicioPorIdUseCase {
  constructor(private readonly exercicioRepository: PrismaExercicioRepository) {}

  async execute(idExercicio: number, idPessoa: number | null): Promise<ExercicioDetalheDTO | null> {
    const exercicio = await this.exercicioRepository.findById(idExercicio);
    if (!exercicio) {
      return null;
    }

    const [cargaMaximaKg, historicoCargas] = await Promise.all([
      idPessoa ? this.exercicioRepository.obterCargaMaximaKg(idExercicio, idPessoa) : Promise.resolve(null),
      idPessoa ? this.exercicioRepository.obterHistoricoCargas(idExercicio, idPessoa) : Promise.resolve([]),
    ]);

    return {
      idExercicio: exercicio.idExercicio!,
      nomeExercicio: exercicio.nomeExercicio,
      grupoMuscular: exercicio.grupoMuscular,
      musculosSecundarios: exercicio.musculosSecundarios ?? [],
      permiteCarga: exercicio.permiteCarga,
      tipoExercicio: exercicio.tipoExercicio,
      cargaMaximaKg,
      historicoCargas,
    };
  }
}
