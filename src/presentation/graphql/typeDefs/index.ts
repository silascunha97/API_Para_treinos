export const typeDefs = `#graphql

  # --- AUTENTICAÇÃO E CONTA ---
  type Usuario {
    id: ID!
    pessoa: Pessoa
  }

  type AuthPayload {
    accessToken: String!
    refreshToken: String!
    usuario: Usuario!
  }

  input RegistrarInput {
    nome: String!
    email: String!
    senha: String!
  }

  # --- PESSOA / PERFIL ---
  type Pessoa {
    id: ID!
    nome: String!
    email: String!
    fotoUrl: String
    metaSemanalTreinos: Int!
    peso: Float
    altura: Float
    taxaMetabolicaBasal: Float
  }

  input AtualizarPessoaInput {
    nome: String
    email: String
    fotoUrl: String
    metaSemanalTreinos: Int
    peso: Float
    altura: Float
    taxaMetabolicaBasal: Float
  }

  # --- EXERCÍCIOS ---
  type HistoricoCarga {
    data: String!
    pesoKg: Float
    repeticoes: Int
  }

  enum TipoExercicio {
    DINAMICO
    ISOMETRICO
    HIBRIDO
  }

  type Exercicio {
    id: ID!
    nome: String!
    grupoMuscular: String
    musculosSecundarios: [String!]!
    cargaMaximaKg: Float
    permiteCarga: Boolean!
    tipoExercicio: TipoExercicio!
    historicoCargas: [HistoricoCarga!]!
  }

  input CriarExercicioInput {
    nome: String!
    grupoMuscular: String
    musculosSecundarios: [String!]
    permiteCarga: Boolean
  }

  # --- MÉTRICAS ---
  type MetricasResumo {
    volumeSemanalTon: Float!
    variacaoVolumePercentual: Float!
    frequenciaSemanal: Int!
    mediaFrequenciaSemanas: Float!
    seriesConcluidas: Int!
    ultimoTreinoTexto: String!
  }

  type EvolucaoVolumeSemana {
    semana: String!
    volumeTon: Float!
  }

  type MelhorMarca {
    exercicioId: ID!
    exercicioNome: String!
    cargaKg: Float!
    repeticoes: Int!
    diasAtras: Int!
  }

  type RecordeIsometrico {
    exercicioId: ID!
    exercicioNome: String!
    maiorTempoSegundos: Int!
    atingidoEm: String!
  }

  # --- TREINO / SESSÃO DE TREINO ---
  type TreinoResumo {
    id: ID!
    titulo: String!
    quantidadeExercicios: Int!
    exerciciosResumo: String!
  }

  type SuaSemana {
    treinosRealizados: Int!
    treinosMeta: Int!
    volumeSemanalTon: Float!
    variacaoVolumePercentual: Float!
    frequenciaPercentual: Float!
    seriesSemana: Int!
  }

  type UltimoTreinoResumo {
    id: ID!
    titulo: String!
    quando: String!
    duracaoMinutos: Int
    volumeTotalTon: Float!
  }

  enum SessaoTreinoStatus {
    EM_ANDAMENTO
    FINALIZADA
  }

  type SessaoTreinoResumo {
    id: ID!
    status: SessaoTreinoStatus!
    inicioEm: String!
    duracaoMinutos: Int
    volumeTotalKg: Float
  }

  input FinalizarSessaoInput {
    observacoes: String
  }

  # --- SÉRIES ---
  enum TipoExecucaoSerie {
    DINAMICA
    ISOMETRICA
    DINAMICA_COM_PAUSA_ISOMETRICA
  }

  type Serie {
    idSerie: ID!
    idSessao: ID!
    idExercicio: ID!
    numeroSerie: Int!
    repsRealizadas: Int
    tempoIsometriaSeg: Int
    tempoPausaIsometricaSeg: Int
    cargaAdicional: Float
    concluido: Boolean!
    tipoExecucaoSinalizada: TipoExecucaoSerie!
  }

  input RegistrarSerieInput {
    idSessao: ID!
    idExercicio: ID!
    numeroSerie: Int!
    repsRealizadas: Int
    tempoIsometriaSeg: Int
    tempoPausaIsometricaSeg: Int
    cargaAdicional: Float
    concluido: Boolean
  }

  # --- QUERIES E MUTATIONS ---
  type Query {
    healthCheck: String!

    # Perfil
    meuPerfil: Pessoa

    # Exercícios
    exercicios(busca: String, grupoMuscular: String): [Exercicio!]!
    exercicio(id: ID!): Exercicio

    # Métricas
    metricasResumo: MetricasResumo!
    evolucaoVolume: [EvolucaoVolumeSemana!]!
    melhoresMarcas: [MelhorMarca!]!
    recordesIsometricos: [RecordeIsometrico!]!

    # Home / Treino
    treinoHoje: TreinoResumo
    suaSemana: SuaSemana!
    ultimoTreino: UltimoTreinoResumo
  }

  type Mutation {
    # Autenticação
    registrar(input: RegistrarInput!): AuthPayload!
    autenticarComSenha(email: String!, senha: String!): AuthPayload!
    autenticarComGoogle(idToken: String!): AuthPayload!

    # Perfil
    atualizarPessoa(input: AtualizarPessoaInput!): Pessoa!

    # Exercícios
    criarExercicio(input: CriarExercicioInput!): Exercicio!

    # Sessão de treino
    # treinoId é opcional: omitido, inicia uma sessão "livre" sem treino/plano associado.
    iniciarSessaoTreino(treinoId: ID): SessaoTreinoResumo!
    finalizarSessaoTreino(sessaoId: ID!, dados: FinalizarSessaoInput!): SessaoTreinoResumo!

    # Séries
    registrarSerie(input: RegistrarSerieInput!): Serie!
  }
`;
