ALTER TYPE "EstadoEmailPedido" ADD VALUE 'superado';

ALTER TABLE "EmailPedido"
    ADD COLUMN "pedidoId" INTEGER REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD COLUMN "etapa" "StatusPedido",
    DROP CONSTRAINT "EmailPedido_origem_exclusiva_check",
    ADD CONSTRAINT "EmailPedido_origem_exclusiva_check" CHECK (
        num_nonnulls("solicitacaoId", "pagamentoId", "pedidoId") = 1
        AND ("pedidoId" IS NULL) = ("etapa" IS NULL)
    );

CREATE UNIQUE INDEX "EmailPedido_pedidoId_etapa_key" ON "EmailPedido"("pedidoId", "etapa");
