ALTER TABLE "Pagamento"
    ADD COLUMN "pixDevolucaoId" VARCHAR(32),
    ADD COLUMN "pixDevolucaoRegistradaEm" TIMESTAMP(3);

CREATE UNIQUE INDEX "Pagamento_pixDevolucaoId_key" ON "Pagamento"("pixDevolucaoId");
