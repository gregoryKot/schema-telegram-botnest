-- «Ответить себе» (путь клиента): слова Здорового Взрослого вне разбора и карточки режима.
CREATE TABLE IF NOT EXISTS "UserSelfAnswer" (
    "id" SERIAL NOT NULL,
    "userId" BIGINT NOT NULL,
    "modeId" TEXT,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "requestKey" TEXT,

    CONSTRAINT "UserSelfAnswer_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "UserSelfAnswer_userId_createdAt_idx" ON "UserSelfAnswer"("userId", "createdAt");

CREATE UNIQUE INDEX IF NOT EXISTS "UserSelfAnswer_requestKey_key" ON "UserSelfAnswer"("requestKey");

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'UserSelfAnswer_userId_fkey' AND conrelid = '"UserSelfAnswer"'::regclass
  ) THEN
    ALTER TABLE "UserSelfAnswer" ADD CONSTRAINT "UserSelfAnswer_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
