-- CreateEnum
CREATE TYPE "TipoExercicio" AS ENUM ('DINAMICO', 'ISOMETRICO', 'HIBRIDO');

-- CreateEnum
CREATE TYPE "ProvedorAutenticacao" AS ENUM ('LOCAL', 'GOOGLE', 'GITHUB');

-- CreateTable
CREATE TABLE "usuario" (
    "id" SERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "email" VARCHAR(100) NOT NULL,
    "senha" VARCHAR(255),
    "avatar_url" TEXT,
    "email_verificado" BOOLEAN NOT NULL DEFAULT false,
    "id_pessoa" INTEGER,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conta" (
    "id" SERIAL NOT NULL,
    "id_usuario" INTEGER NOT NULL,
    "provedor" "ProvedorAutenticacao" NOT NULL,
    "provedor_account_id" TEXT NOT NULL,
    "access_token" TEXT,
    "refresh_token" TEXT,
    "expires_at" INTEGER,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_token" (
    "id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "id_usuario" INTEGER NOT NULL,
    "expira_em" TIMESTAMP(3) NOT NULL,
    "revogado" BOOLEAN NOT NULL DEFAULT false,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_token_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pessoa" (
    "id" SERIAL NOT NULL,
    "peso" DECIMAL(5,2),
    "altura" DECIMAL(3,2),
    "taxa_metabolica_basal" DECIMAL(6,2),
    "meta_semanal_treinos" INTEGER NOT NULL DEFAULT 3,

    CONSTRAINT "pessoa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exercicio" (
    "id_exercicio" SERIAL NOT NULL,
    "nome_exercicio" VARCHAR(100) NOT NULL,
    "grupo_muscular" VARCHAR(50),
    "musculos_secundarios" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "permite_carga" BOOLEAN NOT NULL DEFAULT true,
    "tipo_exercicio" "TipoExercicio" NOT NULL DEFAULT 'DINAMICO',

    CONSTRAINT "exercicio_pkey" PRIMARY KEY ("id_exercicio")
);

-- CreateTable
CREATE TABLE "treino" (
    "id" SERIAL NOT NULL,
    "id_pessoa" INTEGER NOT NULL,
    "titulo" VARCHAR(100) NOT NULL,
    "dia_semana" INTEGER,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "treino_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "treino_exercicio" (
    "id" SERIAL NOT NULL,
    "id_treino" INTEGER NOT NULL,
    "id_exercicio" INTEGER NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "treino_exercicio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessao_treino" (
    "id_sessao" SERIAL NOT NULL,
    "id_pessoa" INTEGER NOT NULL,
    "id_treino" INTEGER,
    "data_hora_inicio" TIMESTAMP(6) NOT NULL,
    "data_hora_fim" TIMESTAMP(6),
    "observacoes" TEXT,

    CONSTRAINT "sessao_treino_pkey" PRIMARY KEY ("id_sessao")
);

-- CreateTable
CREATE TABLE "series" (
    "id_serie" SERIAL NOT NULL,
    "id_sessao" INTEGER NOT NULL,
    "id_exercicio" INTEGER NOT NULL,
    "numero_serie" INTEGER NOT NULL,
    "reps_realizadas" INTEGER,
    "carga_adicional" DECIMAL(5,2),
    "concluido" BOOLEAN DEFAULT false,
    "tempo_isometria_seg" INTEGER,

    CONSTRAINT "series_pkey" PRIMARY KEY ("id_serie")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuario_email_key" ON "usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "usuario_id_pessoa_key" ON "usuario"("id_pessoa");

-- CreateIndex
CREATE UNIQUE INDEX "conta_provedor_provedor_account_id_key" ON "conta"("provedor", "provedor_account_id");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_token_token_hash_key" ON "refresh_token"("token_hash");

-- CreateIndex
CREATE UNIQUE INDEX "treino_exercicio_id_treino_id_exercicio_key" ON "treino_exercicio"("id_treino", "id_exercicio");

-- AddForeignKey
ALTER TABLE "usuario" ADD CONSTRAINT "fk_usuario_pessoa" FOREIGN KEY ("id_pessoa") REFERENCES "pessoa"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "conta" ADD CONSTRAINT "conta_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_token" ADD CONSTRAINT "refresh_token_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treino" ADD CONSTRAINT "fk_treino_pessoa" FOREIGN KEY ("id_pessoa") REFERENCES "pessoa"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "treino_exercicio" ADD CONSTRAINT "fk_treino_exercicio_treino" FOREIGN KEY ("id_treino") REFERENCES "treino"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "treino_exercicio" ADD CONSTRAINT "fk_treino_exercicio_exercicio" FOREIGN KEY ("id_exercicio") REFERENCES "exercicio"("id_exercicio") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "sessao_treino" ADD CONSTRAINT "fk_sessao_pessoa" FOREIGN KEY ("id_pessoa") REFERENCES "pessoa"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "sessao_treino" ADD CONSTRAINT "fk_sessao_treino" FOREIGN KEY ("id_treino") REFERENCES "treino"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "series" ADD CONSTRAINT "fk_series_exercicio" FOREIGN KEY ("id_exercicio") REFERENCES "exercicio"("id_exercicio") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "series" ADD CONSTRAINT "fk_series_sessao" FOREIGN KEY ("id_sessao") REFERENCES "sessao_treino"("id_sessao") ON DELETE CASCADE ON UPDATE NO ACTION;
