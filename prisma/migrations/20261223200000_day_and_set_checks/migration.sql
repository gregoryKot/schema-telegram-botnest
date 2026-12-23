-- Календарные дни (YYYY-MM-DD) и закрытые наборы: база не принимает чужое значение.
-- Есть старые строки с чужим значением — CHECK этого поля не ставится, строки целы.
-- NOT VALID здесь опасен: CHECK проверяется при каждом UPDATE, и такая строка
-- перестала бы сохраняться целиком (вход, настройки, слияние аккаунтов).
DO $$
DECLARE
  c RECORD;
  c_name TEXT;
BEGIN
  FOR c IN
    SELECT tbl, col, format('%I ~ %L', col, '^[0-9]{4}-[0-9]{2}-[0-9]{2}$') AS rule
    FROM (VALUES
      ('Rating', 'date'),
      ('Note', 'date'),
      ('GratitudeDiaryEntry', 'date'),
      ('AppActivity', 'date'),
      ('TherapistNote', 'date'),
      ('PracticePlan', 'scheduledDate'),
      ('UserTask', 'dueDate'),
      ('TherapyPath', 'startDate'),
      ('TherapyRelation', 'therapyStartDate'),
      ('User', 'notifyNextRemindDate'),
      ('User', 'notifySkipAckDate'),
      ('User', 'notifyLastEvalDate'),
      ('User', 'notifyLastFillDate')
    ) AS days(tbl, col)
    UNION ALL
    SELECT tbl, col, format('%I = ANY (%L::text[])', col, vals)
    FROM (VALUES
      ('TherapyPlanItem', 'status', ARRAY['planned', 'active', 'done', 'postponed', 'dropped']),
      ('TherapistCustomMode', 'nodeType', ARRAY['trigger', 'child', 'critic', 'coping', 'healthy', 'custom']),
      ('ModeMap', 'kind', ARRAY['personality', 'problem', 'couple', 'concept', 'free']),
      ('Subscription', 'period', ARRAY['month', 'year']),
      ('Donation', 'source', ARRAY['app', 'game']),
      ('AppActivity', 'source', ARRAY['app', 'bot']),
      ('HealthyAdultPost', 'source', ARRAY['ai', 'pool']),
      ('BroadcastRun', 'kind', ARRAY['service', 'ads']),
      ('BroadcastRun', 'status', ARRAY['pending', 'running', 'done', 'failed', 'cancelled', 'interrupted']),
      ('User', 'addressForm', ARRAY['ty', 'vy'])
    ) AS sets(tbl, col, vals)
  LOOP
    c_name := c.tbl || '_' || c.col || '_check';
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conname = c_name AND conrelid = format('%I', c.tbl)::regclass
    ) THEN
      BEGIN
        EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I CHECK (%s)', c.tbl, c_name, c.rule);
      EXCEPTION WHEN check_violation THEN
        RAISE WARNING '%: есть строки с чужим значением, CHECK не поставлен', c_name;
      END;
    END IF;
  END LOOP;
END $$;
