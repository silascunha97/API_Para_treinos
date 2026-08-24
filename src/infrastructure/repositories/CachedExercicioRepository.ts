import { IExercicioRepository } from '../../domain/repositories/IExercicioRepository';
import { ICacheProvider } from '../../domain/providers/ICacheProvider';
import { IExercicio } from '../../domain/entities/Exercicio';
import { CreateExercicioDTO, UpdateExercicioDTO } from '../../domain/dtos/ExercicioDTOs';

export class CachedExercicioRepository implements IExercicioRepository {
  private readonly CACHE_KEY_ALL = 'exercicios:all';
  private readonly TTL_24H = 86400; // 24 horas

  constructor(
    private readonly decoratee: IExercicioRepository, // Repositório Prisma concreto
    private readonly cache: ICacheProvider
  ) {}

  async findAll(): Promise<IExercicio[]> {
    // 1. Tenta buscar no Redis. Se o cache estiver indisponível (ex: conexão
    // caiu), não deixamos a exceção subir: seguimos como se fosse Cache Miss.
    let cached: IExercicio[] | null = null;
    let cacheDisponivel = true;

    try {
      cached = await this.cache.get<IExercicio[]>(this.CACHE_KEY_ALL);
    } catch (error) {
      cacheDisponivel = false;
    }

    if (cached) {
      return cached;
    }

    // 2. Se não existir (Cache Miss), busca no PostgreSQL via Prisma
    const exercicios: IExercicio[] = await this.decoratee.findAll();

    // 3. Salva no Redis para as próximas chamadas (se o cache estiver disponível)
    if (cacheDisponivel) {
      await this.setSemFalhar(this.CACHE_KEY_ALL, exercicios);
    }

    return exercicios;
  }

  async findById(id: number): Promise<IExercicio | null> {
    const cacheKey = `exercicio:${id}`;
    let cached: IExercicio | null = null;
    let cacheDisponivel = true;

    try {
      cached = await this.cache.get<IExercicio>(cacheKey);
    } catch (error) {
      cacheDisponivel = false;
      // Opcional: logar o erro para depuração, mas não lançar
      // console.warn(`[Cache Error] Falha ao ler cache do exercício ${id}:`, error);
    }

    if (cached) {
      return cached;
    }

    // Fallback para o banco relacional caso o Redis falhe ou dê Cache Miss
    const exercicio = await this.decoratee.findById(id);

    if (exercicio && cacheDisponivel) {
      // Tenta gravar no cache sem travar o fluxo se falhar
      await this.setSemFalhar(cacheKey, exercicio);
    }
    return exercicio;
  }

  async create(data: CreateExercicioDTO): Promise<IExercicio> {
    const novoExercicio = await this.decoratee.create(data);

    // INVALIDAÇÃO DE CACHE: Como um novo exercício entrou no catálogo, limpa o cache geral
    await this.delSemFalhar(this.CACHE_KEY_ALL);

    return novoExercicio;
  }

  async update(data: UpdateExercicioDTO): Promise<IExercicio> {
    const exercicioAtualizado = await this.decoratee.update(data);
    await this.delSemFalhar(this.CACHE_KEY_ALL); // Invalida o cache de todos os exercícios
    await this.delSemFalhar(`exercicio:${exercicioAtualizado.idExercicio}`); // Invalida o cache do exercício específico
    return exercicioAtualizado;
  }
  async delete(idExercicio: number): Promise<boolean> {
    const resultado = await this.decoratee.delete(idExercicio);
    if (resultado) {
      await this.delSemFalhar(this.CACHE_KEY_ALL); // Invalida o cache de todos os exercícios
      await this.delSemFalhar(`exercicio:${idExercicio}`); // Invalida o cache do exercício específico
    }
    return resultado;
  }

  // Grava no cache "best effort": uma falha ao escrever no Redis não pode
  // derrubar uma requisição que já tem o dado correto vindo do banco.
  private async setSemFalhar(chave: string, valor: unknown): Promise<void> {
    try {
      await this.cache.set(chave, valor, this.TTL_24H);
    } catch (error) {
      // Cache indisponível: ignora, o dado já foi retornado a partir do banco.
    }
  }

  // Invalida o cache "best effort": uma falha ao invalidar não pode impedir
  // que a escrita no banco (create/update/delete) seja reportada como sucesso.
  private async delSemFalhar(chave: string): Promise<void> {
    try {
      await this.cache.del(chave);
    } catch (error) {
      // Cache indisponível: ignora, a operação no banco já foi concluída.
    }
  }
}