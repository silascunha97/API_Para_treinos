import { GraphQLError } from 'graphql';
import {
  makeIniciarSessaoTreinoUseCase,
  makeFinalizarSessaoTreinoUseCase,
  makeObterTreinoHojeUseCase,
  makeObterSuaSemanaUseCase,
  makeObterUltimoTreinoUseCase,
  makeRegistrarSerieUseCase,
  getSerieRepository,
  getSessaoTreinoRepository,
} from '../../../main/factories/sessaoTreinoFactory';
import { makeProcessarRecordeIsometricoUseCase } from '../../../main/factories/metricasFactory';
import { GraphQLContext } from '../context';
import { resolverIdPessoa } from './helpers';
import { logger } from '../../../infrastructure/observability/logging/logger';

export interface RegistrarSerieInput {
  idSessao: string;
  idExercicio: string;
  numeroSerie: number;
  repsRealizadas?: number;
  tempoIsometriaSeg?: number;
  tempoPausaIsometricaSeg?: number;
  cargaAdicional?: number;
  concluido?: boolean;
}

function mapSessaoParaResumo(sessao: { idSessao: number | undefined; dataHoraInicio: Date; dataHoraFim: Date | null }, volumeTotalKg: number | null = null) {
  return {
    id: sessao.idSessao,
    status: sessao.dataHoraFim ? 'FINALIZADA' : 'EM_ANDAMENTO',
    inicioEm: sessao.dataHoraInicio.toISOString(),
    duracaoMinutos: sessao.dataHoraFim
      ? Math.round((sessao.dataHoraFim.getTime() - sessao.dataHoraInicio.getTime()) / 60000)
      : null,
    volumeTotalKg,
  };
}

export const sessaoTreinoResolvers = {
  Query: {
    treinoHoje: async (_: unknown, __: unknown, context: GraphQLContext) => {
      const idPessoa = await resolverIdPessoa(context);
      return makeObterTreinoHojeUseCase().execute(idPessoa);
    },

    suaSemana: async (_: unknown, __: unknown, context: GraphQLContext) => {
      const idPessoa = await resolverIdPessoa(context);
      return makeObterSuaSemanaUseCase().execute(idPessoa);
    },

    ultimoTreino: async (_: unknown, __: unknown, context: GraphQLContext) => {
      const idPessoa = await resolverIdPessoa(context);
      return makeObterUltimoTreinoUseCase().execute(idPessoa);
    },
  },
  Mutation: {
    iniciarSessaoTreino: async (_: unknown, args: { treinoId?: string | null }, context: GraphQLContext) => {
      const idPessoa = await resolverIdPessoa(context);
      // treinoId é opcional: permite uma sessão "livre", sem um treino/plano associado
      // (a coluna sessao_treino.id_treino já é nullable no schema para este caso).
      const idTreino = args.treinoId != null ? Number(args.treinoId) : null;
      const sessao = await makeIniciarSessaoTreinoUseCase().execute(idPessoa, idTreino);
      return mapSessaoParaResumo(sessao);
    },

    finalizarSessaoTreino: async (
      _: unknown,
      args: { sessaoId: string; dados: { observacoes?: string } },
      context: GraphQLContext
    ) => {
      const idPessoa = await resolverIdPessoa(context);
      const idSessao = Number(args.sessaoId);

      const sessaoFinalizada = await makeFinalizarSessaoTreinoUseCase().execute(idSessao, idPessoa);
      const volumeTotalKg = await getSerieRepository().obterVolumeTotalSessao(idSessao);

      return mapSessaoParaResumo(sessaoFinalizada, volumeTotalKg);
    },

    registrarSerie: async (_: unknown, args: { input: RegistrarSerieInput }, context: GraphQLContext) => {
      const idPessoa = await resolverIdPessoa(context);
      const idSessao = Number(args.input.idSessao);

      // A sessão precisa existir e pertencer ao usuário autenticado antes de
      // aceitar uma série nela (mesma verificação de posse do finalizarSessaoTreino).
      const sessao = await getSessaoTreinoRepository().findById(idSessao);
      if (!sessao || sessao.idPessoa !== idPessoa) {
        throw new GraphQLError('Sessão de treino não encontrada ou não pertence ao usuário.', {
          extensions: { code: 'FORBIDDEN', http: { status: 403 } },
        });
      }

      let serieRegistrada;
      try {
        serieRegistrada = await makeRegistrarSerieUseCase().execute({
          idSessao,
          idExercicio: Number(args.input.idExercicio),
          numeroSerie: args.input.numeroSerie,
          repsRealizadas: args.input.repsRealizadas,
          tempoIsometriaSeg: args.input.tempoIsometriaSeg,
          tempoPausaIsometricaSeg: args.input.tempoPausaIsometricaSeg,
          cargaAdicional: args.input.cargaAdicional,
          concluido: args.input.concluido,
        });
      } catch (error) {
        // Falha de validação de negócio (ex: nem reps nem isometria informados):
        // 400/BAD_USER_INPUT, não erro interno.
        const message = error instanceof Error ? error.message : 'Não foi possível registrar a série.';
        throw new GraphQLError(message, {
          extensions: { code: 'BAD_USER_INPUT', http: { status: 400 } },
        });
      }

      // Série isométrica pura: avalia/consolida o recorde pessoal de tempo sustentado.
      // Roda depois da série já persistida e nunca falha a mutation por causa disso —
      // é um efeito colateral de métrica, não parte do contrato de registrar a série.
      if (serieRegistrada.tipoExecucaoSinalizada === 'ISOMETRICA' && serieRegistrada.tempoIsometriaSeg) {
        try {
          await makeProcessarRecordeIsometricoUseCase().execute({
            idPessoa,
            idExercicio: serieRegistrada.idExercicio,
            tempoSegundos: serieRegistrada.tempoIsometriaSeg,
          });
        } catch (error) {
          logger.error({ error, idPessoa, idExercicio: serieRegistrada.idExercicio }, 'Falha ao processar recorde isométrico');
        }
      }

      return serieRegistrada;
    },
  },
};
