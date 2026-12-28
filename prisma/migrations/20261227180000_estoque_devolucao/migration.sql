ALTER TABLE "ItemPedido"
    ADD COLUMN "quantidadeReposta" INTEGER,
    ADD COLUMN "estoqueConferidoEm" TIMESTAMP(3),
    ADD CONSTRAINT "ItemPedido_reposicao_valida" CHECK (
        ("quantidadeReposta" IS NULL AND "estoqueConferidoEm" IS NULL)
        OR ("quantidadeReposta" IS NOT NULL AND "estoqueConferidoEm" IS NOT NULL
            AND "quantidadeReposta" BETWEEN 0 AND "quantidade")
    );
