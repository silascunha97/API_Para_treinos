const mockCriarContaUseCase = { execute: jest.fn() };
const mockAutenticarComSenhaUseCase = { execute: jest.fn() };
const mockAutenticarComGoogleUseCase = { execute: jest.fn() };

// O resolver cria seus use cases via fábrica (não recebe nada via context),
// então é essa fronteira que precisa ser mockada, não o Prisma.
jest.mock('../../../main/factories/authFactory', () => ({
  makeCriarContaUseCase: () => mockCriarContaUseCase,
  makeAutenticarComSenhaUseCase: () => mockAutenticarComSenhaUseCase,
  makeAutenticarComGoogleUseCase: () => mockAutenticarComGoogleUseCase,
}));

import { authResolvers } from './authResolvers';

describe('AuthResolvers', () => {
  beforeEach(() => {
    mockCriarContaUseCase.execute.mockReset();
    mockAutenticarComSenhaUseCase.execute.mockReset();
    mockAutenticarComGoogleUseCase.execute.mockReset();
  });

  it('deve lançar erro se o UseCase de autenticação falhar', async () => {
    mockAutenticarComSenhaUseCase.execute.mockRejectedValue(new Error('Credenciais inválidas'));

    const args = { email: 'a@a.com', senha: '123' };

    await expect(
      authResolvers.Mutation.autenticarComSenha(null, args)
    ).rejects.toThrow('Credenciais inválidas');
  });

  describe('Mutations', () => {
    it('deve chamar o use case de criar conta com os parâmetros corretos', async () => {
      const args = { input: { nome: 'Augusto', email: 'a@a.com', senha: '123' } };
      const expectedOutput = { accessToken: 'token', usuario: { id: 1 } };

      mockCriarContaUseCase.execute.mockResolvedValue(expectedOutput);

      const result = await authResolvers.Mutation.registrar(null, args);

      expect(mockCriarContaUseCase.execute).toHaveBeenCalledWith(args.input);
      expect(result).toEqual(expectedOutput);
    });

    it('deve chamar o use case de autenticação por senha e retornar o token', async () => {
      const args = { email: 'a@a.com', senha: '123' };
      const expectedOutput = { accessToken: 'token', refreshToken: 'refresh' };

      mockAutenticarComSenhaUseCase.execute.mockResolvedValue(expectedOutput);
      // O resolver não recebe o contexto diretamente, ele cria o useCase internamente.
      const result = await authResolvers.Mutation.autenticarComSenha(null, args);

      expect(mockAutenticarComSenhaUseCase.execute).toHaveBeenCalledWith({ email: args.email, senha: args.senha });
      expect(result).toEqual(expectedOutput);
    });

    it('deve chamar o use case de autenticação via Google e retornar o token', async () => {
      const args = { idToken: 'token_google_valido' };
      const expectedOutput = { accessToken: 'token', refreshToken: 'refresh' };

      mockAutenticarComGoogleUseCase.execute.mockResolvedValue(expectedOutput);

      const result = await authResolvers.Mutation.autenticarComGoogle(null, args);

      expect(mockAutenticarComGoogleUseCase.execute).toHaveBeenCalledWith('token_google_valido');
      expect(result).toEqual(expectedOutput);
    });

    it('deve propagar o erro quando a autenticação via Google falhar', async () => {
      mockAutenticarComGoogleUseCase.execute.mockRejectedValue(
        new Error('Token do Google inválido ou expirado.')
      );

      const args = { idToken: 'token_invalido' };

      await expect(authResolvers.Mutation.autenticarComGoogle(null, args)).rejects.toThrow(
        'Token do Google inválido ou expirado.'
      );
    });
  });
});
