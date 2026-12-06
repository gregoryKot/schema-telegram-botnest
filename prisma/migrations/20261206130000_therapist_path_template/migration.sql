-- Личные шаблоны «Пути» терапевта: name и body шифруются приложением. Идемпотентна.
CREATE TABLE IF NOT EXISTS "TherapistPathTemplate" (
    "id" SERIAL NOT NULL,
    "userId" BIGINT NOT NULL,
    "name" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TherapistPathTemplate_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "TherapistPathTemplate_userId_idx" ON "TherapistPathTemplate"("userId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'TherapistPathTemplate_userId_fkey'
  ) THEN
    ALTER TABLE "TherapistPathTemplate"
      ADD CONSTRAINT "TherapistPathTemplate_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
