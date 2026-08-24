import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express5';
import cors from 'cors';
import express, { Application } from 'express';
import http from 'http';
import { GraphQLContext, buildGraphQLContext } from './context';
import { formatGraphQLError } from '../errors/formatError';
import { resolvers } from './resolvers'; // Import actual resolvers
import { typeDefs } from './typeDefs';
import { startTreinoWorkers } from '../../infrastructure/workers/treinoMetricsWorker';
import { httpMetricsMiddleware } from '../../infrastructure/observability/metrics/httpMetrics';
import { createGraphQLMetricsPlugin } from '../../infrastructure/observability/metrics/graphqlMetrics';
import { registerObservabilityRoutes } from '../http/observabilityRoutes';


export async function createGraphQLServer(): Promise<{
  app: Application;
  httpServer: http.Server;
}> {
  const app = express();
  const httpServer = http.createServer(app);

  // Introspection expõe todo o schema GraphQL (tipos, campos, mutations, docs)
  // a qualquer cliente, mesmo não autenticado — em produção isso facilita
  // reconhecimento da API por um atacante e não deve ficar disponível.
  // O @apollo/server v5 já teria esse mesmo comportamento por padrão
  // (introspection = isDev quando a opção não é informada), mas deixamos
  // explícito aqui para não depender de um default implícito da lib, que
  // pode mudar entre versões, e para o comportamento em produção ficar
  // auditável só de olhar este arquivo.
  const introspectionHabilitada = process.env.NODE_ENV !== 'production';

  const server = new ApolloServer<GraphQLContext>({
    typeDefs,
    resolvers, // Use actual resolvers
    formatError: formatGraphQLError,
    introspection: introspectionHabilitada,
    // Métricas por operação GraphQL (rate/latência/erro, ver graphqlMetrics.ts). O tracing
    // por operação/resolver já é coberto pela auto-instrumentação OpenTelemetry registrada
    // em observability/tracing/instrumentation.ts, então não duplicamos spans aqui.
    plugins: [createGraphQLMetricsPlugin<GraphQLContext>()],
  });

  await server.start();

  // Métricas HTTP (todas as rotas, inclusive /graphql) — precisa vir antes das rotas para
  // capturar status/duração de toda requisição que passar pelo Express.
  app.use(httpMetricsMiddleware);

  // Endpoints de observabilidade (liveness/readiness/scrape do Prometheus), separados do
  // /graphql.
  registerObservabilityRoutes(app);

  app.use(
    '/graphql',
    cors<cors.CorsRequest>(),
    express.json(),
    expressMiddleware(server, {
      // Decodifica o Bearer JWT do header Authorization e popula context.usuario
      // (mesma lógica usada pelo guard requireAuth em ./guards/graph.guards.ts).
      context: buildGraphQLContext,
    }),
  );

  return { app, httpServer };

  async function bootstrap() {
  // Iniciar consumidor de mensagens do RabbitMQ
  await startTreinoWorkers();

  // Iniciar servidor Apollo / Express
  console.log('🚀 API de Treinos pronta e operando com RabbitMQ.');
}

}
