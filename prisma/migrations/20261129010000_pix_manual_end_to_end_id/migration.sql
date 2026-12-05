ALTER TABLE "Pagamento" ADD COLUMN "pixEndToEndId" VARCHAR(32);

CREATE UNIQUE INDEX "Pagamento_pixEndToEndId_key" ON "Pagamento"("pixEndToEndId");
