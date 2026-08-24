import { IExercicioRepository } from '../../../domain/repositories/IExercicioRepository';
import { IExercicio } from '../../../domain/entities/Exercicio';

export class ListarExerciciosUseCase {
  constructor(private readonly exercicioRepository: IExercicioRepository) {}

  async execute(): Promise<IExercicio[]> {
    return await this.exercicioRepository.findAll();
  }
}