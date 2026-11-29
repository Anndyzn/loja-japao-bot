CREATE TABLE "SolicitacaoPosVenda" (
    "id" SERIAL NOT NULL,
    "pedidoId" INTEGER NOT NULL,
    "tipo" VARCHAR(30) NOT NULL,
    "descricao" VARCHAR(500),
    "status" VARCHAR(20) NOT NULL DEFAULT 'aberta',
    "resolucao" VARCHAR(500),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SolicitacaoPosVenda_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SolicitacaoPosVenda_pedidoId_status_idx" ON "SolicitacaoPosVenda"("pedidoId", "status");

ALTER TABLE "SolicitacaoPosVenda" ADD CONSTRAINT "SolicitacaoPosVenda_pedidoId_fkey"
    FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;
