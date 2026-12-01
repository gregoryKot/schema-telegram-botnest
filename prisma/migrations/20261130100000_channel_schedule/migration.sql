-- Расписание канала «ЗВ»: одна строка настроек. Идемпотентно.
CREATE TABLE IF NOT EXISTS "ChannelSchedule" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "paused" BOOLEAN NOT NULL DEFAULT false,
    "days" INTEGER[],
    "times" TEXT[],
    "exact" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChannelSchedule_pkey" PRIMARY KEY ("id")
);

-- Текущее поведение: все дни, 09:00 и 18:00, случайная минута, не на паузе.
INSERT INTO "ChannelSchedule" ("id", "paused", "days", "times", "exact", "updatedAt")
VALUES (1, false, ARRAY[1,2,3,4,5,6,7], ARRAY['09:00','18:00'], false, NOW())
ON CONFLICT ("id") DO NOTHING;
