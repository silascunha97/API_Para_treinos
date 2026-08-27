import {
  makeObterMetricasResumoUseCase,
  makeObterEvolucaoVolumeUseCase,
  makeObterMelhoresMarcasUseCase,
  makeObterRecordesIsometricosUseCase,
} from '../../../main/factories/metricasFactory';
import { GraphQLContext } from '../context';
import { resolverIdPessoa } from './helpers';

export const metricasResolvers = {
  Query: {
    metricasResumo: async (_: unknown, __: unknown, context: GraphQLContext) => {
      const idPessoa = await resolverIdPessoa(context);
      return makeObterMetricasResumoUseCase().execute(idPessoa);
    },

    evolucaoVolume: async (_: unknown, __: unknown, context: GraphQLContext) => {
      const idPessoa = await resolverIdPessoa(context);
      return makeObterEvolucaoVolumeUseCase().execute(idPessoa);
    },

    melhoresMarcas: async (_: unknown, __: unknown, context: GraphQLContext) => {
      const idPessoa = await resolverIdPessoa(context);
      return makeObterMelhoresMarcasUseCase().execute(idPessoa);
    },

    recordesIsometricos: async (_: unknown, __: unknown, context: GraphQLContext) => {
      const idPessoa = await resolverIdPessoa(context);
      const recordes = await makeObterRecordesIsometricosUseCase().execute(idPessoa);
      return recordes.map((recorde) => ({
        ...recorde,
        atingidoEm: recorde.atingidoEm.toISOString(),
      }));
    },
  },
};
