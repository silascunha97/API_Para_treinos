import { formatGraphQLError } from './formatError';
import { GraphQLError, GraphQLFormattedError } from 'graphql';

describe('formatGraphQLError', () => {
  const NODE_ENV_ORIGINAL = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = NODE_ENV_ORIGINAL;
  });

  it('deve retornar a mensagem original para erros conhecidos ou de validação (ex: 400)', () => {
    process.env.NODE_ENV = 'production';

    const erroConhecido = new GraphQLError('E-mail já está em uso.', {
      extensions: { code: 'BAD_USER_INPUT' },
    });
    const formattedError: GraphQLFormattedError = {
      message: erroConhecido.message,
      extensions: erroConhecido.extensions,
    };

    const resultado = formatGraphQLError(formattedError, erroConhecido);

    expect(resultado.message).toBe('E-mail já está em uso.');
  });

  it('deve mascarar erros internos do servidor (ex: erro de banco de dados) em produção', () => {
    process.env.NODE_ENV = 'production';

    const erroInterno = new GraphQLError('Erro de conexão com o banco', {
      extensions: { code: 'INTERNAL_SERVER_ERROR' },
    });
    const formattedError: GraphQLFormattedError = {
      message: erroInterno.message,
      extensions: erroInterno.extensions,
    };

    const resultado = formatGraphQLError(formattedError, erroInterno);

    // Verifica se ele escondeu o erro real e mostrou uma mensagem amigável
    expect(resultado.message).toBe('Ocorreu um erro interno no servidor.');
  });

  it('não deve mascarar erros internos fora de produção (ex: ambiente de teste/dev)', () => {
    process.env.NODE_ENV = 'test';

    const erroInterno = new GraphQLError('Erro de conexão com o banco', {
      extensions: { code: 'INTERNAL_SERVER_ERROR' },
    });
    const formattedError: GraphQLFormattedError = {
      message: erroInterno.message,
      extensions: erroInterno.extensions,
    };

    const resultado = formatGraphQLError(formattedError, erroInterno);

    expect(resultado.message).toBe('Erro de conexão com o banco');
  });
});
