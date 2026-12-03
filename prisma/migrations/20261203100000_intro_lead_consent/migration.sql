-- Заявка «Написать» хранит факт согласия (ч. 1 ст. 9 152-ФЗ): время и какие
-- документы были приняты. Старые строки — NULL. Миграция идемпотентна.
ALTER TABLE "IntroLead" ADD COLUMN IF NOT EXISTS "consentAt" TIMESTAMP(3);
ALTER TABLE "IntroLead" ADD COLUMN IF NOT EXISTS "privacyDoc" TEXT;
ALTER TABLE "IntroLead" ADD COLUMN IF NOT EXISTS "pdConsentDoc" TEXT;
