import { PrismaPessoaRepository } from './PrismaPessoaRepository';
import { prisma } from '../database/prisma/prismaClient';

jest.mock('../database/prisma/prismaClient', () => ({
  prisma: {
    pessoa: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
  },
}));

// Fake de Prisma.Decimal: em produção peso/altura/taxaMetabolicaBasal chegam
// como Decimal (têm .toNumber()), não como number puro.
const asDecimal = (value: number) => ({ toNumber: () => value });

describe('PrismaPessoaRepository', () => {
  let repository: PrismaPessoaRepository;

  beforeEach(() => {
    jest.clearAllMocks();
    repository = new PrismaPessoaRepository();
  });

  describe('findById', () => {
    it('deve buscar uma pessoa por ID e converter os campos Decimal para number', async () => {
      const mockPessoaPrisma = {
        id: 1,
        peso: asDecimal(82.5),
        altura: asDecimal(1.83),
        taxaMetabolicaBasal: asDecimal(1800),
      };
      (prisma.pessoa.findUnique as jest.Mock).mockResolvedValue(mockPessoaPrisma);

      const result = await repository.findById(1);

      expect(prisma.pessoa.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result).toEqual({
        id: 1,
        peso: 82.5,
        altura: 1.83,
        taxaMetabolicaBasal: 1800,
      });
    });

    it('deve retornar null quando a pessoa não for encontrada', async () => {
      (prisma.pessoa.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await repository.findById(999);

      expect(result).toBeNull();
    });

    it('deve retornar campos nulos quando peso/altura/taxaMetabolicaBasal não estiverem preenchidos', async () => {
      const mockPessoaPrisma = { id: 2, peso: null, altura: null, taxaMetabolicaBasal: null };
      (prisma.pessoa.findUnique as jest.Mock).mockResolvedValue(mockPessoaPrisma);

      const result = await repository.findById(2);

      expect(result).toEqual({ id: 2, peso: null, altura: null, taxaMetabolicaBasal: null });
    });
  });

  describe('create', () => {
    it('deve criar uma pessoa e retornar os dados convertidos', async () => {
      const mockPessoaPrisma = {
        id: 1,
        peso: asDecimal(70),
        altura: asDecimal(1.7),
        taxaMetabolicaBasal: null,
      };
      (prisma.pessoa.create as jest.Mock).mockResolvedValue(mockPessoaPrisma);

      const result = await repository.create({ peso: 70, altura: 1.7 });

      expect(prisma.pessoa.create).toHaveBeenCalledWith({ data: { peso: 70, altura: 1.7 } });
      expect(result).toEqual({ id: 1, peso: 70, altura: 1.7, taxaMetabolicaBasal: null });
    });
  });

  describe('update', () => {
    it('deve atualizar uma pessoa e retornar os dados convertidos', async () => {
      const mockPessoaPrisma = {
        id: 1,
        peso: asDecimal(75),
        altura: asDecimal(1.75),
        taxaMetabolicaBasal: asDecimal(1700),
      };
      (prisma.pessoa.update as jest.Mock).mockResolvedValue(mockPessoaPrisma);

      const result = await repository.update({ id: 1, peso: 75, altura: 1.75 });

      // O 'id' deve ser extraído para a cláusula 'where', não indo no 'data'
      expect(prisma.pessoa.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { peso: 75, altura: 1.75 },
      });
      expect(result).toEqual({ id: 1, peso: 75, altura: 1.75, taxaMetabolicaBasal: 1700 });
    });
  });

  describe('delete', () => {
    it('deve retornar true quando a pessoa for encontrada e removida', async () => {
      (prisma.pessoa.deleteMany as jest.Mock).mockResolvedValue({ count: 1 });

      const result = await repository.delete(1);

      expect(prisma.pessoa.deleteMany).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result).toBe(true);
    });

    it('deve retornar false quando nenhuma pessoa for encontrada para remover', async () => {
      (prisma.pessoa.deleteMany as jest.Mock).mockResolvedValue({ count: 0 });

      const result = await repository.delete(999);

      expect(result).toBe(false);
    });
  });
});
