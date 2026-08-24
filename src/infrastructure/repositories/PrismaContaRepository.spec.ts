import { PrismaContaRepository } from './PrismaContaRepository';
import { prisma } from '../database/prisma/prismaClient';
import { ProvedorAutenticacao } from '../../generated/prisma/client';

jest.mock('../database/prisma/prismaClient', () => ({
  prisma: {
    // Changed findFirst to findUnique to match the repository implementation
    conta: { findUnique: jest.fn(), create: jest.fn() },
  },
}));

describe('PrismaContaRepository', () => {
  let repository: PrismaContaRepository;

  beforeEach(() => {
    jest.clearAllMocks();
    repository = new PrismaContaRepository();
  });

  it('deve buscar conta por provedor e ID da conta no provedor', async () => {
    // Adjusted mockConta to match ContaEntity structure and use ProvedorAutenticacao enum
    const mockConta = { id: 1, idUsuario: 10, provedor: ProvedorAutenticacao.GOOGLE, provedorAccountId: '12345' };
    (prisma.conta.findUnique as jest.Mock).mockResolvedValue(mockConta);

    // Changed method name from findByProvider to findByProviderAccount and used enum for provider
    const result = await repository.findByProviderAccount(ProvedorAutenticacao.GOOGLE, '12345');

    // Changed findFirst to findUnique and adjusted the where clause to match the composite key
    expect(prisma.conta.findUnique).toHaveBeenCalledWith({
      where: {
        provedor_provedorAccountId: { provedor: ProvedorAutenticacao.GOOGLE, provedorAccountId: '12345' },
      },
    });
    expect(result).toEqual(mockConta);
  });
});