-- Подписка, оформленная вошедшим пользователем, привязывается к userId
-- (раньше только telegramId — подписка с сайта переживала удаление и слияние аккаунта).
ALTER TABLE "Subscription" ADD COLUMN IF NOT EXISTS "userId" BIGINT;
CREATE INDEX IF NOT EXISTS "Subscription_userId_idx" ON "Subscription"("userId");
