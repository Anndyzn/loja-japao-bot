CREATE TABLE "CobrancaMercadoPagoEncerrada" (
    "id" SERIAL NOT NULL,
    "pedidoId" INTEGER NOT NULL,
    "chave" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "vendedorId" TEXT,
    "checkoutUrl" TEXT,
    "total" DECIMAL(10,2) NOT NULL,
    "requisicao" JSONB NOT NULL,
    "status" TEXT NOT NULL,
    "revisao" BOOLEAN NOT NULL DEFAULT false,
    "atualizadaRemotoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL,
    "encerradaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CobrancaMercadoPagoEncerrada_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CobrancaMercadoPagoEncerrada_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "CobrancaMercadoPagoEncerrada_chave_key" ON "CobrancaMercadoPagoEncerrada"("chave");
CREATE UNIQUE INDEX "CobrancaMercadoPagoEncerrada_orderId_key" ON "CobrancaMercadoPagoEncerrada"("orderId");
CREATE INDEX "CobrancaMercadoPagoEncerrada_pedidoId_idx" ON "CobrancaMercadoPagoEncerrada"("pedidoId");
