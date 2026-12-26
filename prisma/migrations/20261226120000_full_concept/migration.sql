-- «Полная концептуализация»: документ пары терапевт–клиент (шифротекст JSON пишет приложение).
CREATE TABLE IF NOT EXISTS "FullConcept" (
    "id" SERIAL NOT NULL,
    "therapistId" BIGINT NOT NULL,
    "clientId" BIGINT NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{}',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FullConcept_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "FullConcept_therapistId_clientId_key" ON "FullConcept"("therapistId", "clientId");

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'FullConcept_therapistId_fkey' AND conrelid = '"FullConcept"'::regclass
  ) THEN
    ALTER TABLE "FullConcept" ADD CONSTRAINT "FullConcept_therapistId_fkey"
      FOREIGN KEY ("therapistId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
