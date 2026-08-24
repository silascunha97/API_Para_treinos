const mockObterMeuPerfilUseCase = { execute: jest.fn() };
const mockAtualizarPessoaUseCase = { execute: jest.fn() };

// O resolver cria seus use cases via fábrica (não recebe nada via context),
// então é essa fronteira que precisa ser mockada, não o Prisma.
jest.mock('../../../main/factories/pessoaFactory', () => ({
  makeObterMeuPerfilUseCase: () => mockObterMeuPerfilUseCase,
  makeAtualizarPessoaUseCase: () => mockAtualizarPessoaUseCase,
}));

import { pessoaResolvers } from './pessoaResolvers';
import { GraphQLContext } from '../context';

describe('pessoaResolvers', () => {
  beforeEach(() => {
    mockObterMeuPerfilUseCase.execute.mockReset();
    mockAtualizarPessoaUseCase.execute.mockReset();
  });

  describe('Queries', () => {
    it('deve chamar o use case para obter o perfil do usuário autenticado', async () => {
      const context: GraphQLContext = { usuario: { sub: 1, email: 'a@a.com' } };
      const expectedOutput = { id: 1, nome: 'Augusto', email: 'a@a.com' };

      mockObterMeuPerfilUseCase.execute.mockResolvedValue(expectedOutput);

      const result = await pessoaResolvers.Query.meuPerfil(null, undefined, context);

      expect(mockObterMeuPerfilUseCase.execute).toHaveBeenCalledWith(1);
      expect(result).toEqual(expectedOutput);
    });

    it('deve lançar erro de não autorizado quando o contexto não tiver usuário', async () => {
      const context: GraphQLContext = { usuario: null };

      await expect(pessoaResolvers.Query.meuPerfil(null, undefined, context)).rejects.toThrow(
        'Acesso não autorizado. Token ausente ou inválido.'
      );
      expect(mockObterMeuPerfilUseCase.execute).not.toHaveBeenCalled();
    });
  });

  describe('Mutations', () => {
    it('deve chamar o use case para atualizar a pessoa com os dados informados', async () => {
      const context: GraphQLContext = { usuario: { sub: 1, email: 'a@a.com' } };
      const args = { input: { peso: 82, altura: 1.83 } };
      const expectedOutput = { id: 1, ...args.input };

      mockAtualizarPessoaUseCase.execute.mockResolvedValue(expectedOutput);

      const result = await pessoaResolvers.Mutation.atualizarPessoa(null, args, context);

      expect(mockAtualizarPessoaUseCase.execute).toHaveBeenCalledWith(1, args.input);
      expect(result).toEqual(expectedOutput);
    });
  });
});
