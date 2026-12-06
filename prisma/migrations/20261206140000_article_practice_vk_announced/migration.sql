-- Отметка «анонс ушёл на стену VK-сообщества практики»: одна статья — один пост.
-- Уже опубликованные статьи считаются анонсированными, чтобы первый запуск не залил стену архивом.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'Article' AND column_name = 'practiceVkAnnouncedAt'
  ) THEN
    ALTER TABLE "Article" ADD COLUMN "practiceVkAnnouncedAt" TIMESTAMP(3);
    UPDATE "Article" SET "practiceVkAnnouncedAt" = "createdAt";
  END IF;
END $$;
