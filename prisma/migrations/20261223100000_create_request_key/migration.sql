-- Ключ повтора создающего запроса: таймаут у клиента + «Сохранить» ещё раз = та же строка (src/utils/create-once.ts).
ALTER TABLE "SchemaDiaryEntry" ADD COLUMN IF NOT EXISTS "requestKey" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "SchemaDiaryEntry_requestKey_key" ON "SchemaDiaryEntry"("requestKey");
ALTER TABLE "ModeDiaryEntry" ADD COLUMN IF NOT EXISTS "requestKey" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "ModeDiaryEntry_requestKey_key" ON "ModeDiaryEntry"("requestKey");
ALTER TABLE "UserPractice" ADD COLUMN IF NOT EXISTS "requestKey" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "UserPractice_requestKey_key" ON "UserPractice"("requestKey");
ALTER TABLE "PracticePlan" ADD COLUMN IF NOT EXISTS "requestKey" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "PracticePlan_requestKey_key" ON "PracticePlan"("requestKey");
ALTER TABLE "UserBeliefCheck" ADD COLUMN IF NOT EXISTS "requestKey" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "UserBeliefCheck_requestKey_key" ON "UserBeliefCheck"("requestKey");
ALTER TABLE "UserLetter" ADD COLUMN IF NOT EXISTS "requestKey" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "UserLetter_requestKey_key" ON "UserLetter"("requestKey");
ALTER TABLE "UserFlashcard" ADD COLUMN IF NOT EXISTS "requestKey" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "UserFlashcard_requestKey_key" ON "UserFlashcard"("requestKey");
ALTER TABLE "UserPhraseCheck" ADD COLUMN IF NOT EXISTS "requestKey" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "UserPhraseCheck_requestKey_key" ON "UserPhraseCheck"("requestKey");
