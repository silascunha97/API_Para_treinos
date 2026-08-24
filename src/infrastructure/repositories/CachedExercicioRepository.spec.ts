import { CachedExercicioRepository } from './CachedExercicioRepository';

describe('CachedExercicioRepository', () => {
  let repository: CachedExercicioRepository;
  let mockInnerRepo: any;
  let mockCacheProvider: any;

  beforeEach(() => {
    mockInnerRepo = {
      findAll: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    mockCacheProvider = { get: jest.fn(), set: jest.fn(), del: jest.fn() };
    repository = new CachedExercicioRepository(mockInnerRepo, mockCacheProvider);
  });

  describe('findAll', () => {
    it('deve retornar dados do cache se existirem (Cache Hit)', async () => {
      const mockExercicios = [{ id: 1, nome: 'Agachamento' }];
      // ICacheProvider.get<T> já retorna o valor desserializado (a serialização
      // é responsabilidade da implementação concreta do cache, ex: RedisAdapter)
      mockCacheProvider.get.mockResolvedValue(mockExercicios);

      const result = await repository.findAll();

      expect(result).toEqual(mockExercicios);
      expect(mockInnerRepo.findAll).not.toHaveBeenCalled();
    });

    it('deve buscar no banco e salvar no cache se o cache estiver vazio (Cache Miss)', async () => {
      const mockExercicios = [{ id: 1, nome: 'Agachamento' }];
      mockCacheProvider.get.mockResolvedValue(null);
      mockInnerRepo.findAll.mockResolvedValue(mockExercicios);

      const result = await repository.findAll();

      expect(mockInnerRepo.findAll).toHaveBeenCalled();
      // ICacheProvider.set recebe o valor cru (unknown); quem serializa é a implementação concreta
      expect(mockCacheProvider.set).toHaveBeenCalledWith(
        expect.any(String),
        mockExercicios,
        expect.any(Number)
      );

      expect(result).toEqual(mockExercicios);
    });

    it('deve buscar no banco e não lançar exceção se a leitura do cache falhar', async () => {
      const mockExercicios = [{ id: 1, nome: 'Agachamento' }];
      mockCacheProvider.get.mockRejectedValue(new Error('Cache Connection Down'));
      mockInnerRepo.findAll.mockResolvedValue(mockExercicios);

      const result = await repository.findAll();

      expect(result).toEqual(mockExercicios);
      expect(mockInnerRepo.findAll).toHaveBeenCalled();
      // Se a leitura falhou, o cache é tratado como indisponível: não tenta gravar
      expect(mockCacheProvider.set).not.toHaveBeenCalled();
    });

    it('não deve lançar exceção se a gravação no cache falhar após Cache Miss', async () => {
      const mockExercicios = [{ id: 1, nome: 'Agachamento' }];
      mockCacheProvider.get.mockResolvedValue(null);
      mockCacheProvider.set.mockRejectedValue(new Error('Cache Connection Down'));
      mockInnerRepo.findAll.mockResolvedValue(mockExercicios);

      const result = await repository.findAll();

      expect(result).toEqual(mockExercicios);
    });
  });

  describe('findById', () => {
    it('deve retornar o exercício do cache se existir (Cache Hit)', async () => {
      const mockExercicio = { idExercicio: 1, nomeExercicio: 'Agachamento' };
      mockCacheProvider.get.mockResolvedValue(mockExercicio);

      const result = await repository.findById(1);

      expect(result).toEqual(mockExercicio);
      expect(mockInnerRepo.findById).not.toHaveBeenCalled();
    });

    it('deve buscar no banco e salvar no cache se o cache estiver vazio (Cache Miss)', async () => {
      const mockExercicio = { idExercicio: 1, nomeExercicio: 'Agachamento' };
      mockCacheProvider.get.mockResolvedValue(null);
      mockInnerRepo.findById.mockResolvedValue(mockExercicio);

      const result = await repository.findById(1);

      expect(mockInnerRepo.findById).toHaveBeenCalledWith(1);
      expect(mockCacheProvider.set).toHaveBeenCalledWith(
        'exercicio:1',
        mockExercicio,
        expect.any(Number)
      );
      expect(result).toEqual(mockExercicio);
    });

    it('deve retornar null e não salvar no cache quando o exercício não existir', async () => {
      mockCacheProvider.get.mockResolvedValue(null);
      mockInnerRepo.findById.mockResolvedValue(null);

      const result = await repository.findById(999);

      expect(result).toBeNull();
      expect(mockCacheProvider.set).not.toHaveBeenCalled();
    });

    it('deve buscar no banco de dados e não salvar no cache se o cache falhar ao ler', async () => {
      const mockExercicio = { idExercicio: 1, nomeExercicio: 'Agachamento' };
      mockCacheProvider.get.mockRejectedValue(new Error('Cache Connection Down'));
      mockInnerRepo.findById.mockResolvedValue(mockExercicio);

      const result = await repository.findById(1);

      expect(result).toEqual(mockExercicio);
      expect(mockInnerRepo.findById).toHaveBeenCalledWith(1);
      // O set não deve ser chamado se o get falhou (ou se o findById retornou null)
      expect(mockCacheProvider.set).not.toHaveBeenCalled();
    });

    // Exemplo de teste de resiliência (Redis Down)
    it('deve buscar no banco caso o Redis falhe e não lançar exceção', async () => {
      const mockExercicio = { idExercicio: 1, nomeExercicio: 'Agachamento' };
      mockCacheProvider.get.mockRejectedValue(new Error('Redis offline'));
      mockInnerRepo.findById.mockResolvedValue(mockExercicio);

      const result = await repository.findById(1);

      expect(result).toEqual(mockExercicio);
      expect(mockInnerRepo.findById).toHaveBeenCalledWith(1);
      expect(mockCacheProvider.set).not.toHaveBeenCalled();
    });

    it('não deve lançar exceção se a gravação no cache falhar após Cache Miss', async () => {
      const mockExercicio = { idExercicio: 1, nomeExercicio: 'Agachamento' };
      mockCacheProvider.get.mockResolvedValue(null);
      mockCacheProvider.set.mockRejectedValue(new Error('Cache Connection Down'));
      mockInnerRepo.findById.mockResolvedValue(mockExercicio);

      const result = await repository.findById(1);

      expect(result).toEqual(mockExercicio);
    });
  });

  describe('create', () => {
    it('deve persistir no banco e invalidar o cache geral de exercícios', async () => {
      const dto = { nomeExercicio: 'Supino', grupoMuscular: 'Peito' };
      const novoExercicio = { idExercicio: 1, ...dto };
      mockInnerRepo.create.mockResolvedValue(novoExercicio);

      const result = await repository.create(dto as any);

      expect(mockInnerRepo.create).toHaveBeenCalledWith(dto);
      expect(mockCacheProvider.del).toHaveBeenCalledWith('exercicios:all');
      expect(result).toEqual(novoExercicio);
    });

    it('deve persistir no banco com sucesso mesmo se a invalidação do cache falhar', async () => {
      const dto = { nomeExercicio: 'Supino', grupoMuscular: 'Peito' };
      const novoExercicio = { idExercicio: 1, ...dto };
      mockInnerRepo.create.mockResolvedValue(novoExercicio);
      mockCacheProvider.del.mockRejectedValue(new Error('Cache Connection Down'));

      const result = await repository.create(dto as any);

      expect(result).toEqual(novoExercicio);
    });
  });

  describe('update', () => {
    it('deve atualizar no banco e invalidar tanto o cache geral quanto o do item específico', async () => {
      const dto = { idExercicio: 1, nomeExercicio: 'Supino Reto' };
      const exercicioAtualizado = { idExercicio: 1, nomeExercicio: 'Supino Reto', grupoMuscular: 'Peito' };
      mockInnerRepo.update.mockResolvedValue(exercicioAtualizado);

      const result = await repository.update(dto as any);

      expect(mockInnerRepo.update).toHaveBeenCalledWith(dto);
      expect(mockCacheProvider.del).toHaveBeenCalledWith('exercicios:all');
      expect(mockCacheProvider.del).toHaveBeenCalledWith('exercicio:1');
      expect(result).toEqual(exercicioAtualizado);
    });

    it('deve atualizar no banco com sucesso mesmo se a invalidação do cache falhar', async () => {
      const dto = { idExercicio: 1, nomeExercicio: 'Supino Reto' };
      const exercicioAtualizado = { idExercicio: 1, nomeExercicio: 'Supino Reto', grupoMuscular: 'Peito' };
      mockInnerRepo.update.mockResolvedValue(exercicioAtualizado);
      mockCacheProvider.del.mockRejectedValue(new Error('Cache Connection Down'));

      const result = await repository.update(dto as any);

      expect(result).toEqual(exercicioAtualizado);
    });
  });

  describe('delete', () => {
    it('deve remover do banco e invalidar o cache quando a exclusão for bem-sucedida', async () => {
      mockInnerRepo.delete.mockResolvedValue(true);

      const result = await repository.delete(1);

      expect(mockInnerRepo.delete).toHaveBeenCalledWith(1);
      expect(mockCacheProvider.del).toHaveBeenCalledWith('exercicios:all');
      expect(mockCacheProvider.del).toHaveBeenCalledWith('exercicio:1');
      expect(result).toBe(true);
    });

    it('não deve invalidar o cache quando a exclusão não encontrar o exercício', async () => {
      mockInnerRepo.delete.mockResolvedValue(false);

      const result = await repository.delete(999);

      expect(result).toBe(false);
      expect(mockCacheProvider.del).not.toHaveBeenCalled();
    });

    it('deve remover do banco com sucesso mesmo se a invalidação do cache falhar', async () => {
      mockInnerRepo.delete.mockResolvedValue(true);
      mockCacheProvider.del.mockRejectedValue(new Error('Cache Connection Down'));

      const result = await repository.delete(1);

      expect(result).toBe(true);
    });
  });
});
