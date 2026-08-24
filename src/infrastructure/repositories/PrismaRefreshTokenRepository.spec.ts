import { PrismaRefreshTokenRepository } from './PrismaRefreshTokenRepository';
import { prisma } from '../database/prisma/prismaClient';

jest.mock('../database/prisma/prismaClient', () => ({
  prisma: {
    refreshToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      delete: jest.fn(),
      updateMany: jest.fn(),
    },
  },
}));

describe('PrismaRefreshTokenRepository', () => {
  let repository: PrismaRefreshTokenRepository;

  beforeEach(() => {
    jest.clearAllMocks();
    repository = new PrismaRefreshTokenRepository();
  });

  it('deve salvar um novo refresh token', async () => {
    const mockExpiraEm = new Date();
    const mockToken = { id: 1, idUsuario: 1, tokenHash: 'refresh_xyz', expiraEm: mockExpiraEm, revogado: false };
    (prisma.refreshToken.create as jest.Mock).mockResolvedValue(mockToken);

    const result = await repository.create(1, 'refresh_xyz', mockExpiraEm);

    expect(prisma.refreshToken.create).toHaveBeenCalledWith({
      data: { idUsuario: 1, tokenHash: 'refresh_xyz', expiraEm: mockExpiraEm, revogado: false },
    });
    // Assert the returned entity matches the mock
    expect(result).toEqual(mockToken);
  });

  describe('findByTokenHash', () => {
    it('deve retornar o refresh token quando o hash existir', async () => {
      const mockExpiraEm = new Date();
      const mockToken = { id: 1, idUsuario: 1, tokenHash: 'refresh_xyz', expiraEm: mockExpiraEm, revogado: false };
      (prisma.refreshToken.findUnique as jest.Mock).mockResolvedValue(mockToken);

      const result = await repository.findByTokenHash('refresh_xyz');

      expect(prisma.refreshToken.findUnique).toHaveBeenCalledWith({ where: { tokenHash: 'refresh_xyz' } });
      expect(result).toEqual(mockToken);
    });

    it('deve retornar null quando o hash do refresh token não for encontrado', async () => {
      (prisma.refreshToken.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await repository.findByTokenHash('hash_inexistente');

      expect(result).toBeNull();
    });
  });

  describe('revokeByUserId', () => {
    it('deve revogar todos os refresh tokens ativos do usuário', async () => {
      (prisma.refreshToken.updateMany as jest.Mock).mockResolvedValue({ count: 2 });

      await repository.revokeByUserId(1);

      expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { idUsuario: 1, revogado: false },
        data: { revogado: true },
      });
    });
  });
});