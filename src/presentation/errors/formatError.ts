import { GraphQLFormattedError } from 'graphql';
import { unwrapResolverError } from '@apollo/server/errors';
import { logger } from '../../infrastructure/observability/logging/logger';

// Códigos que representam rejeição esperada de input/acesso do cliente (senha
// errada, campo faltando, token ausente, query malformada) - não são bugs do
// servidor e não devem poluir o log como se fossem. Só o que sobra fora
// dessa lista (ex.: INTERNAL_SERVER_ERROR, exceptions não tratadas) é logado.
const CODIGOS_ESPERADOS_DO_CLIENTE = new Set([
  'BAD_USER_INPUT',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'GRAPHQL_VALIDATION_FAILED',
  'GRAPHQL_PARSE_FAILED',
]);

export const formatGraphQLError = (
  formattedError: GraphQLFormattedError,
  error: unknown
): GraphQLFormattedError => {
  const originalError = (unwrapResolverError(error) as any)?.originalError;
  const codigo = formattedError.extensions?.code;
  const isErroEsperadoDoCliente = typeof codigo === 'string' && CODIGOS_ESPERADOS_DO_CLIENTE.has(codigo);

  // Log interno do erro no ambiente de desenvolvimento - só para o que
  // realmente merece investigação (erro interno/inesperado do servidor).
  // trace_id/span_id do span ativo (se tracing estiver ligado) vão junto no log automaticamente
  // via mixin() do logger, nunca na resposta ao cliente - permite pular do log direto pro
  // trace no Grafana/Tempo.
  if (process.env.NODE_ENV === 'development' && !isErroEsperadoDoCliente) {
    logger.error({ err: originalError || formattedError }, 'Erro no GraphQL');
  }

  // Oculta detalhes sensíveis de erros internos/unhandled em produção
  if (process.env.NODE_ENV === 'production') {
    if (formattedError.extensions?.code === 'INTERNAL_SERVER_ERROR') {
      return {
        message: 'Ocorreu um erro interno no servidor.',
        extensions: {
          code: 'INTERNAL_SERVER_ERROR',
        },
      };
    }
  }

  return formattedError;
};