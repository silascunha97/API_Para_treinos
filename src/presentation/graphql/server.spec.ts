import request from 'supertest';
import { createGraphQLServer } from './server';

// Ping simples só pra confirmar que o schema responde a introspection quando habilitada,
// e que a validação falha (GRAPHQL_VALIDATION_FAILED) quando desabilitada — sem depender
// de banco/Redis/RabbitMQ, já que createGraphQLServer() não inicia nenhum desses.
const INTROSPECTION_QUERY = '{ __schema { queryType { name } } }';

describe('createGraphQLServer - introspection por ambiente', () => {
  const NODE_ENV_ORIGINAL = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = NODE_ENV_ORIGINAL;
  });

  it('mantém introspection habilitada em desenvolvimento', async () => {
    process.env.NODE_ENV = 'development';
    const { app } = await createGraphQLServer();

    const response = await request(app)
      .post('/graphql')
      .send({ query: INTROSPECTION_QUERY });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.__schema.queryType.name).toBe('Query');
  });

  it('desabilita introspection em produção', async () => {
    process.env.NODE_ENV = 'production';
    const { app } = await createGraphQLServer();

    const response = await request(app)
      .post('/graphql')
      .send({ query: INTROSPECTION_QUERY });

    expect(response.body.data).toBeUndefined();
    expect(response.body.errors?.[0]?.extensions?.code).toBe('GRAPHQL_VALIDATION_FAILED');
  });
});
