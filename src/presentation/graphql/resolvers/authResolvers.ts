import { GraphQLError } from 'graphql';
import { makeCriarContaUseCase, makeAutenticarComSenhaUseCase, makeAutenticarComGoogleUseCase } from '../../../main/factories/authFactory';

export const authResolvers = {
  Mutation: {
    registrar: async (_: unknown, args: { input: { nome: string; email: string; senha: string } }) => {
      const criarContaUseCase = makeCriarContaUseCase();
      return await criarContaUseCase.execute(args.input);
    },

    autenticarComSenha: async (_: unknown, args: { email: string; senha: string }) => {
      const autenticarComSenhaUseCase = makeAutenticarComSenhaUseCase();
      try {
        return await autenticarComSenhaUseCase.execute({ email: args.email, senha: args.senha });
      } catch (error) {
        // E-mail inexistente, senha incorreta ou conta social sem senha: falha de
        // autenticação esperada, não erro interno. Classifica como 401/UNAUTHENTICATED
        // em vez de deixar o Apollo tratar como INTERNAL_SERVER_ERROR (500 + stacktrace).
        const message = error instanceof Error ? error.message : 'Falha na autenticação.';
        throw new GraphQLError(message, {
          extensions: { code: 'UNAUTHENTICATED', http: { status: 401 } },
        });
      }
    },

    autenticarComGoogle: async (_: unknown, args: { idToken: string }) => {
      const useCase = makeAutenticarComGoogleUseCase();
      return await useCase.execute(args.idToken);
    },
  },
};