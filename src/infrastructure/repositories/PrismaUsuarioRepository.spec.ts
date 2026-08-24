import { PrismaUsuarioRepository } from './PrismaUsuarioRepository';
import { prisma } from '../database/prisma/prismaClient';

jest.mock('../database/prisma/prismaClient', () => ({
  prisma: {
    usuario: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  },
}));

describe('PrismaUsuarioRepository', () => {
  let repository: PrismaUsuarioRepository;

  beforeEach(() => {
    jest.clearAllMocks();
    repository = new PrismaUsuarioRepository();
  });

  describe('findByEmail', () => {
    it('deve buscar um usuário pelo e-mail', async () => {
      const mockUsuario = { id: 1, nome: 'Augusto', email: 'augusto@teste.com', senha: 'hash' };
      (prisma.usuario.findUnique as jest.Mock).mockResolvedValue(mockUsuario);

      const result = await repository.findByEmail('augusto@teste.com');

      expect(prisma.usuario.findUnique).toHaveBeenCalledWith({ where: { email: 'augusto@teste.com' } });
      expect(result).toEqual(mockUsuario);
    });

    it('deve retornar null quando o e-mail não estiver cadastrado', async () => {
      (prisma.usuario.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await repository.findByEmail('inexistente@teste.com');

      expect(result).toBeNull();
    });
  });

  describe('findById', () => {
    it('deve buscar um usuário pelo ID', async () => {
      const mockUsuario = { id: 1, nome: 'Augusto', email: 'augusto@teste.com', senha: 'hash' };
      (prisma.usuario.findUnique as jest.Mock).mockResolvedValue(mockUsuario);

      const result = await repository.findById(1);

      expect(prisma.usuario.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result).toEqual(mockUsuario);
    });

    it('deve retornar null quando o ID não existir', async () => {
      (prisma.usuario.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await repository.findById(999);

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('deve criar um usuário salvando o hash da senha no campo "senha"', async () => {
      const mockUsuarioCriado = { id: 1, nome: 'Augusto', email: 'augusto@teste.com', senha: 'hash_seguro' };
      (prisma.usuario.create as jest.Mock).mockResolvedValue(mockUsuarioCriado);

      const result = await repository.create({
        nome: 'Augusto',
        email: 'augusto@teste.com',
        senha: 'SenhaEmTexto123',
        senhaHash: 'hash_seguro',
      });

      expect(prisma.usuario.create).toHaveBeenCalledWith({
        data: {
          nome: 'Augusto',
          email: 'augusto@teste.com',
          senha: 'hash_seguro', // nunca a senha em texto puro, sempre o hash
          idPessoa: null,
        },
      });
      expect(result).toEqual(mockUsuarioCriado);
    });

    it('deve associar o idPessoa quando informado', async () => {
      const mockUsuarioCriado = { id: 1, nome: 'Augusto', email: 'augusto@teste.com', senha: 'hash_seguro', idPessoa: 5 };
      (prisma.usuario.create as jest.Mock).mockResolvedValue(mockUsuarioCriado);

      await repository.create({
        nome: 'Augusto',
        email: 'augusto@teste.com',
        senha: 'SenhaEmTexto123',
        senhaHash: 'hash_seguro',
        idPessoa: 5,
      });

      expect(prisma.usuario.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ idPessoa: 5 }),
      });
    });
  });
});
