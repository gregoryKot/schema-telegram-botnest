-- Одноразовые номера вопроса «впервые здесь?» перед созданием аккаунта (src/auth/first-login/).
CREATE TABLE IF NOT EXISTS "FirstLoginNonce" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "FirstLoginNonce_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "FirstLoginNonce_expiresAt_idx" ON "FirstLoginNonce"("expiresAt");
