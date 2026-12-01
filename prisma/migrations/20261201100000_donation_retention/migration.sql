-- Пожертвование: связь с вошедшим донором и отметка обезличивания. Email и
-- комментарий стираются через 30 дней после оплаты (donation-retention.service.ts)
-- и сразу при удалении аккаунта (account.delete.ts). Миграция идемпотентна.
ALTER TABLE "Donation" ADD COLUMN IF NOT EXISTS "userId" BIGINT;
ALTER TABLE "Donation" ADD COLUMN IF NOT EXISTS "anonymizedAt" TIMESTAMP(3);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Donation_userId_fkey'
  ) THEN
    ALTER TABLE "Donation"
      ADD CONSTRAINT "Donation_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "Donation_userId_idx" ON "Donation"("userId");
