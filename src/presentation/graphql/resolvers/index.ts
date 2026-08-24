import { pessoaResolvers } from './pessoaResolvers';
import { authResolvers } from './authResolvers';
import { exercicioResolvers } from './exercicioResolvers';
import { sessaoTreinoResolvers } from './sessaoTreinoResolvers';
import { metricasResolvers } from './metricasResolvers';
import { makeObterMeuPerfilUseCase } from '../../../main/factories/pessoaFactory';

export const resolvers = {
  Query: {
    healthCheck: async () => 'API is healthy',
    ...pessoaResolvers.Query,
    ...exercicioResolvers.Query,
    ...sessaoTreinoResolvers.Query,
    ...metricasResolvers.Query,
  },
  Mutation: {
    ...authResolvers.Mutation,
    ...pessoaResolvers.Mutation,
    ...exercicioResolvers.Mutation,
    ...sessaoTreinoResolvers.Mutation,
  },
  // O AuthPayload devolve um Usuario "cru" (id + dados do token); o campo
  // pessoa é resolvido sob demanda, criando o perfil físico na primeira vez
  // que for necessário (ex: logo após o cadastro).
  Usuario: {
    pessoa: async (parent: { id: number }) => makeObterMeuPerfilUseCase().execute(parent.id),
  },
};
