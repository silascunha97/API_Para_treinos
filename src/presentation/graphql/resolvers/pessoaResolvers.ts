import { makeObterMeuPerfilUseCase, makeAtualizarPessoaUseCase } from '../../../main/factories/pessoaFactory';
import { AtualizarPessoaInputDTO } from '../../../application/use-cases/pessoa/AtualizarPessoaUseCase';
import { GraphQLContext } from '../context';
import { requireAuth } from '../guards/graph.guards';

export const pessoaResolvers = {
  Query: {
    meuPerfil: async (_: unknown, __: unknown, context: GraphQLContext) => {
      const payload = requireAuth(context);
      return await makeObterMeuPerfilUseCase().execute(payload.sub);
    },
  },
  Mutation: {
    atualizarPessoa: async (_: unknown, args: { input: AtualizarPessoaInputDTO }, context: GraphQLContext) => {
      const payload = requireAuth(context);
      return await makeAtualizarPessoaUseCase().execute(payload.sub, args.input);
    },
  },
};
