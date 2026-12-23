-- FK на "User" там, где связь держалась только на реестрах удаления и слияния.
-- Строки не удаляются: FK ставится NOT VALID (действует для новых строк), затем
-- проверяется на старых. Нашлись сироты — FK остаётся NOT VALID, миграция не падает.
DO $$
DECLARE
  fk RECORD;
  fk_name TEXT;
BEGIN
  FOR fk IN SELECT * FROM (VALUES
    ('TherapistNote', 'therapistId'),
    ('TherapyPlanItem', 'therapistId'),
    ('TherapyPath', 'therapistId'),
    ('ClientConceptualization', 'therapistId'),
    ('TherapistCustomMode', 'therapistId'),
    ('ModeMap', 'therapistId'),
    ('EmailToken', 'userId'),
    ('LoginTicket', 'approvedUserId')
  ) AS t(tbl, col)
  LOOP
    fk_name := fk.tbl || '_' || fk.col || '_fkey';
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conname = fk_name AND conrelid = format('%I', fk.tbl)::regclass
    ) THEN
      EXECUTE format(
        'ALTER TABLE %I ADD CONSTRAINT %I FOREIGN KEY (%I) REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE NOT VALID',
        fk.tbl, fk_name, fk.col);
    END IF;
    BEGIN
      EXECUTE format('ALTER TABLE %I VALIDATE CONSTRAINT %I', fk.tbl, fk_name);
    EXCEPTION WHEN foreign_key_violation THEN
      RAISE WARNING '%: есть строки без аккаунта, FK оставлен NOT VALID', fk_name;
    END;
  END LOOP;
END $$;
