import { PrismaExercicioRepository } from './PrismaExercicioRepository';
import { prisma } from '../database/prisma/prismaClient';

jest.mock('../database/prisma/prismaClient', () => ({
  prisma: {
    exercicio: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

describe('PrismaExercicioRepository', () => {
  let repository: PrismaExercicioRepository;

  beforeEach(() => {
    jest.clearAllMocks();
    repository = new PrismaExercicioRepository();
  });

  describe('findById', () => {
    it('deve buscar um exercício por ID', async () => {
      const mockExercicio = { idExercicio: 1, nomeExercicio: 'Agachamento', grupoMuscular: 'Pernas', permiteCarga: true, tipoExercicio: 'DINAMICO' };
      (prisma.exercicio.findUnique as jest.Mock).mockResolvedValue(mockExercicio);

      const result = await repository.findById(1);

      expect(prisma.exercicio.findUnique).toHaveBeenCalledWith({ where: { idExercicio: 1 } });
      expect(result).toEqual(mockExercicio);
    });

    it('deve retornar null quando o exercício não existir', async () => {
      (prisma.exercicio.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await repository.findById(999);

      expect(result).toBeNull();
    });
  });

  describe('findAll', () => {
    it('deve retornar todos os exercícios ordenados por nome', async () => {
      const mockExercicios = [
        { idExercicio: 1, nomeExercicio: 'Agachamento', grupoMuscular: 'Pernas', permiteCarga: true, tipoExercicio: 'DINAMICO' },
        { idExercicio: 2, nomeExercicio: 'Supino', grupoMuscular: 'Peito', permiteCarga: true, tipoExercicio: 'DINAMICO' },
      ];
      (prisma.exercicio.findMany as jest.Mock).mockResolvedValue(mockExercicios);

      const result = await repository.findAll();

      expect(prisma.exercicio.findMany).toHaveBeenCalledWith({ orderBy: { nomeExercicio: 'asc' } });
      expect(result).toEqual(mockExercicios);
    });
  });

  describe('create', () => {
    it('deve criar um exercício aplicando os valores padrão de grupoMuscular e permiteCarga', async () => {
      const mockExercicioCriado = { idExercicio: 1, nomeExercicio: 'Agachamento', grupoMuscular: null, permiteCarga: true, tipoExercicio: 'DINAMICO' };
      (prisma.exercicio.create as jest.Mock).mockResolvedValue(mockExercicioCriado);

      const result = await repository.create({ nomeExercicio: 'Agachamento' });

      expect(prisma.exercicio.create).toHaveBeenCalledWith({
        data: { nomeExercicio: 'Agachamento', grupoMuscular: null, musculosSecundarios: [], permiteCarga: true },
      });
      expect(result).toEqual(mockExercicioCriado);
    });

    it('deve respeitar grupoMuscular e permiteCarga quando informados', async () => {
      const mockExercicioCriado = { idExercicio: 2, nomeExercicio: 'Rosca', grupoMuscular: 'Bíceps', permiteCarga: false, tipoExercicio: 'ISOMETRICO' };
      (prisma.exercicio.create as jest.Mock).mockResolvedValue(mockExercicioCriado);

      await repository.create({ nomeExercicio: 'Rosca', grupoMuscular: 'Bíceps', permiteCarga: false });

      expect(prisma.exercicio.create).toHaveBeenCalledWith({
        data: { nomeExercicio: 'Rosca', grupoMuscular: 'Bíceps', musculosSecundarios: [], permiteCarga: false },
      });
    });
  });

  describe('update', () => {
    it('deve atualizar um exercício pelo ID sem incluir idExercicio no payload de dados', async () => {
      const mockExercicioAtualizado = { idExercicio: 1, nomeExercicio: 'Agachamento Livre', grupoMuscular: 'Pernas', permiteCarga: true, tipoExercicio: 'DINAMICO' };
      (prisma.exercicio.update as jest.Mock).mockResolvedValue(mockExercicioAtualizado);

      const result = await repository.update({ idExercicio: 1, nomeExercicio: 'Agachamento Livre' });

      expect(prisma.exercicio.update).toHaveBeenCalledWith({
        where: { idExercicio: 1 },
        data: { nomeExercicio: 'Agachamento Livre' },
      });
      expect(result).toEqual(mockExercicioAtualizado);
    });
  });

  describe('delete', () => {
    it('deve retornar true quando o exercício for excluído', async () => {
      (prisma.exercicio.delete as jest.Mock).mockResolvedValue({ idExercicio: 1 });

      const result = await repository.delete(1);

      expect(prisma.exercicio.delete).toHaveBeenCalledWith({ where: { idExercicio: 1 } });
      expect(result).toBe(true);
    });
  });
});
