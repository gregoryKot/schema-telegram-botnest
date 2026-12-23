-- Замер планов (№28): пары читаются по любой стороне, /stats — практики за окно.
CREATE INDEX IF NOT EXISTS "Pair_userId1_idx" ON "Pair"("userId1");
CREATE INDEX IF NOT EXISTS "Pair_userId2_idx" ON "Pair"("userId2");
CREATE INDEX IF NOT EXISTS "PracticeSession_createdAt_idx" ON "PracticeSession"("createdAt");
