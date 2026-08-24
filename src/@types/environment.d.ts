declare global {
  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: 'development' | 'production' | 'test';
      PORT: string;
      DATABASE_URL: string;

      // Observabilidade (ver src/infrastructure/observability/config.ts) — todas opcionais,
      // com defaults sensatos aplicados no código quando ausentes.
      OBSERVABILITY_ENABLED?: string;
      OTEL_SERVICE_NAME?: string;
      OTEL_EXPORTER_OTLP_ENDPOINT?: string;
      OTEL_TRACES_SAMPLER?: string;
      OTEL_TRACES_SAMPLER_ARG?: string;
      LOG_LEVEL?: string;
    }
  }
}

export {};