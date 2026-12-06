CREATE TABLE "SessaoAdmin" (
    "tokenHash" VARCHAR(64) NOT NULL,
    "adminId" INTEGER NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SessaoAdmin_pkey" PRIMARY KEY ("tokenHash"),
    CONSTRAINT "SessaoAdmin_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "SessaoAdmin_adminId_idx" ON "SessaoAdmin"("adminId");
CREATE INDEX "SessaoAdmin_expiraEm_idx" ON "SessaoAdmin"("expiraEm");
