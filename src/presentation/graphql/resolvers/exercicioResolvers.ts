import {
  makeListarExerciciosCatalogoUseCase,
  makeObterExercicioPorIdUseCase,
  makeCriarExercicioUseCase,
} from '../../../main/factories/exercicioFactory';
import { GraphQLContext } from '../context';
import { requireAuth } from '../guards/graph.guards';
import { resolverIdPessoa, mapExercicioParaGraphQL } from './helpers';

export const exercicioResolvers = {
  Query: {
    exercicios: async (_: unknown, args: { busca?: string; grupoMuscular?: string }, context: GraphQLContext) => {
      // Catálogo é público, mas quando logado enriquece com a marca pessoal do usuário.
      const idPessoa = context.usuario ? await resolverIdPessoa(context) : null;
      const exercicios = await makeListarExerciciosCatalogoUseCase().execute(
        { busca: args.busca, grupoMuscular: args.grupoMuscular },
        idPessoa
      );

      return exercicios.map((exercicio) => ({
        id: exercicio.idExercicio,
        nome: exercicio.nomeExercicio,
        grupoMuscular: exercicio.grupoMuscular,
        musculosSecundarios: exercicio.musculosSecundarios,
        cargaMaximaKg: exercicio.cargaMaximaKg,
        permiteCarga: exercicio.permiteCarga,
        tipoExercicio: exercicio.tipoExercicio,
        historicoCargas: [],
      }));
    },

    exercicio: async (_: unknown, args: { id: string }, context: GraphQLContext) => {
      const idPessoa = context.usuario ? await resolverIdPessoa(context) : null;
      const exercicio = await makeObterExercicioPorIdUseCase().execute(Number(args.id), idPessoa);

      if (!exercicio) {
        return null;
      }

      return {
        id: exercicio.idExercicio,
        nome: exercicio.nomeExercicio,
        grupoMuscular: exercicio.grupoMuscular,
        musculosSecundarios: exercicio.musculosSecundarios,
        cargaMaximaKg: exercicio.cargaMaximaKg,
        permiteCarga: exercicio.permiteCarga,
        tipoExercicio: exercicio.tipoExercicio,
        historicoCargas: exercicio.historicoCargas.map((item) => ({
          data: item.data.toISOString(),
          pesoKg: item.pesoKg,
          repeticoes: item.repeticoes,
        })),
      };
    },
  },
  Mutation: {
    criarExercicio: async (
      _: unknown,
      args: { input: { nome: string; grupoMuscular?: string; musculosSecundarios?: string[]; permiteCarga?: boolean } },
      context: GraphQLContext
    ) => {
      requireAuth(context);
      const exercicio = await makeCriarExercicioUseCase().execute({
        nomeExercicio: args.input.nome,
        grupoMuscular: args.input.grupoMuscular,
        musculosSecundarios: args.input.musculosSecundarios,
        permiteCarga: args.input.permiteCarga,
      });

      return mapExercicioParaGraphQL(exercicio);
    },
  },
};
