-- «Мой план на трудный день» (путь клиента, шаг 5): один на человека.
CREATE TABLE IF NOT EXISTS "UserHardDayPlan" (
    "userId" BIGINT NOT NULL,
    "phrase" TEXT NOT NULL,
    "actions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserHardDayPlan_pkey" PRIMARY KEY ("userId")
);

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'UserHardDayPlan_userId_fkey' AND conrelid = '"UserHardDayPlan"'::regclass
  ) THEN
    ALTER TABLE "UserHardDayPlan" ADD CONSTRAINT "UserHardDayPlan_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
