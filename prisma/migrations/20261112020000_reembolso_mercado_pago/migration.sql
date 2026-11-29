ALTER TYPE "StatusPagamento" ADD VALUE 'reembolsado';

CREATE TABLE "ReembolsoMercadoPago" (
    "pedidoId" INTEGER NOT NULL,
    "solicitacaoId" INTEGER NOT NULL,
    "chave" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'solicitado',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmadoEm" TIMESTAMP(3),
    CONSTRAINT "ReembolsoMercadoPago_pkey" PRIMARY KEY ("pedidoId")
);
CREATE UNIQUE INDEX "ReembolsoMercadoPago_chave_key" ON "ReembolsoMercadoPago"("chave");
CREATE UNIQUE INDEX "ReembolsoMercadoPago_orderId_key" ON "ReembolsoMercadoPago"("orderId");
ALTER TABLE "ReembolsoMercadoPago" ADD CONSTRAINT "ReembolsoMercadoPago_pedidoId_fkey"
    FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
