CREATE TYPE "EstadoEmailPedido" AS ENUM ('pendente', 'enviando', 'enviado', 'falhou', 'sem_destinatario');

CREATE TABLE "EmailPedido" (
    "id" SERIAL NOT NULL,
    "solicitacaoId" INTEGER,
    "pagamentoId" INTEGER,
    "estado" "EstadoEmailPedido" NOT NULL DEFAULT 'pendente',
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    "proximaTentativaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "enviadoEm" TIMESTAMP(3),
    CONSTRAINT "EmailPedido_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "EmailPedido_origem_exclusiva_check" CHECK (("solicitacaoId" IS NULL) <> ("pagamentoId" IS NULL))
);

CREATE UNIQUE INDEX "EmailPedido_solicitacaoId_key" ON "EmailPedido"("solicitacaoId");
CREATE UNIQUE INDEX "EmailPedido_pagamentoId_key" ON "EmailPedido"("pagamentoId");
CREATE INDEX "EmailPedido_estado_proximaTentativaEm_idx" ON "EmailPedido"("estado", "proximaTentativaEm");

ALTER TABLE "EmailPedido" ADD CONSTRAINT "EmailPedido_solicitacaoId_fkey" FOREIGN KEY ("solicitacaoId") REFERENCES "SolicitacaoPosVenda"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EmailPedido" ADD CONSTRAINT "EmailPedido_pagamentoId_fkey" FOREIGN KEY ("pagamentoId") REFERENCES "Pagamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;
