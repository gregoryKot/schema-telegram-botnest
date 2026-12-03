-- Бронь слота хранит согласие на ПДн (ч. 1 ст. 9 152-ФЗ) отдельно от оферты:
-- время и какой документ принят. Старые строки — NULL. Миграция идемпотентна.
ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "pdConsentAt" TIMESTAMP(3);
ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "pdConsentDoc" TEXT;
