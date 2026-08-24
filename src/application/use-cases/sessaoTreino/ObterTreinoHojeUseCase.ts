import { ITreinoRepository } from '../../../domain/repositories/ITreinoRepository';

export interface TreinoHojeDTO {
  id: number;
  titulo: string;
  quantidadeExercicios: number;
  exerciciosResumo: string;
}

export class ObterTreinoHojeUseCase {
  constructor(private readonly treinoRepository: ITreinoRepository) {}

  async execute(idPessoa: number, hoje: Date = new Date()): Promise<TreinoHojeDTO | null> {
    const diaSemana = hoje.getDay(); // 0=domingo .. 6=sábado
    const treino = await this.treinoRepository.buscarPorDiaSemana(idPessoa, diaSemana);

    if (!treino) {
      return null;
    }

    return {
      id: treino.id,
      titulo: treino.titulo,
      quantidadeExercicios: treino.exercicios.length,
      exerciciosResumo: treino.exercicios.map((exercicio) => exercicio.nomeExercicio).join(', '),
    };
  }
}
