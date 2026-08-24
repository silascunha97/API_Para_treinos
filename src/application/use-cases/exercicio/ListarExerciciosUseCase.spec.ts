import { ListarExerciciosUseCase } from './ListarExerciciosUseCase';
import { IExercicioRepository } from '../../../domain/repositories/IExercicioRepository';
import { CreateExercicioDTO, UpdateExercicioDTO } from '@src/domain/dtos/ExercicioDTOs';
import { Exercicio, IExercicioProps } from '@src/domain/entities/Exercicio';


class InMemoryExercicioRepository implements IExercicioRepository {
  public exercicios: Exercicio[] = [];
  private nextId = 1;

  async findById(idExercicio: number): Promise<Exercicio | null> {
      return Promise.resolve(this.exercicios.find(e => e.idExercicio === idExercicio) ?? null);
  }

  async create(data: IExercicioProps): Promise<Exercicio> {
      const exercicio = new Exercicio({ idExercicio: this.nextId++, ...data });
      this.exercicios.push(exercicio);
      return Promise.resolve(exercicio);
  }

  async update(data: UpdateExercicioDTO): Promise<Exercicio> {
    const index = this.exercicios.findIndex(e => e.idExercicio === data.idExercicio);
    if (index === -1) {
      throw new Error(`Exercicio with id ${data.idExercicio} not found.`);
    }
    const existingExercicio = this.exercicios[index]!;
    const updatedExercicio = new Exercicio({
      ...existingExercicio, // Copy existing properties
      ...data, // Override with new data
      idExercicio: existingExercicio.idExercicio as number, // Ensure ID is preserved
    });
    this.exercicios[index] = updatedExercicio;
    return Promise.resolve(updatedExercicio);
  }

  async delete(idExercicio: number): Promise<boolean> {
    const initialLength = this.exercicios.length;
    this.exercicios = this.exercicios.filter(e => e.idExercicio !== idExercicio);
    return Promise.resolve(this.exercicios.length < initialLength);
  }
  async findAll(): Promise<Exercicio[]> { return Promise.resolve(this.exercicios); }
  async findByGrupoMuscular(grupo: string): Promise<Exercicio[]> { return Promise.resolve(this.exercicios.filter((e) => e.grupoMuscular === grupo)); }
}

describe('ListarExerciciosUseCase', () => {
  let exercicioRepository: InMemoryExercicioRepository;
  let useCase: ListarExerciciosUseCase;

  beforeEach(() => {
    exercicioRepository = new InMemoryExercicioRepository();
    useCase = new ListarExerciciosUseCase(exercicioRepository);
  });

  it('deve retornar uma lista vazia quando não houver exercícios cadastrados', async () => {
    const resultado = await useCase.execute();

    expect(resultado).toEqual([]);
    expect(resultado).toHaveLength(0);
  });

  it('deve retornar todos os exercícios cadastrados no banco', async () => {
    await exercicioRepository.create({ nomeExercicio: 'Barra Fixa', grupoMuscular: 'Costas' });
    await exercicioRepository.create({ nomeExercicio: 'Paralelas', grupoMuscular: 'Peito' });

    const resultado = await useCase.execute();

    expect(resultado).toHaveLength(2);
    expect(resultado[0]!.nomeExercicio).toBe('Barra Fixa');
    expect(resultado[1]!.nomeExercicio).toBe('Paralelas');
  });
});