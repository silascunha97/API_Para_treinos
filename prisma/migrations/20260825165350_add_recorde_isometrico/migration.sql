-- CreateTable
CREATE TABLE "recorde_isometrico" (
    "id_recorde" SERIAL NOT NULL,
    "id_pessoa" INTEGER NOT NULL,
    "id_exercicio" INTEGER NOT NULL,
    "maior_tempo_segundos" INTEGER NOT NULL,
    "atingido_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recorde_isometrico_pkey" PRIMARY KEY ("id_recorde")
);

-- CreateIndex
CREATE UNIQUE INDEX "recorde_isometrico_id_pessoa_id_exercicio_key" ON "recorde_isometrico"("id_pessoa", "id_exercicio");

-- AddForeignKey
ALTER TABLE "recorde_isometrico" ADD CONSTRAINT "fk_recorde_isometrico_pessoa" FOREIGN KEY ("id_pessoa") REFERENCES "pessoa"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "recorde_isometrico" ADD CONSTRAINT "fk_recorde_isometrico_exercicio" FOREIGN KEY ("id_exercicio") REFERENCES "exercicio"("id_exercicio") ON DELETE CASCADE ON UPDATE NO ACTION;
