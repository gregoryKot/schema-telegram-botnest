// Смысл окон первого входа: исходы приглашения берут знаки OUTCOME_LOOK, шаги согласий — знаки из
// словаря; оттенков здесь нет.
import { describe, it, expect } from 'vitest';
import { OUTCOME_LOOK, SIGN_KEYS } from '../../../../shared/src/theme/entityLook';
import {
  CONSENT_LOOK, CONSENT_STEPS, JOIN_DONE_LOOK, JOIN_STALE_LOOK, alertParts, hasLongWord, joinLook,
} from './entryLook';

describe('entryLook', () => {
  it('исходы приглашения — «готово» и «устарело» таблицы исходов', () => {
    expect(JOIN_DONE_LOOK).toEqual({ sign: OUTCOME_LOOK.done.sign });
    expect(JOIN_STALE_LOOK).toEqual({ sign: OUTCOME_LOOK.wait.sign });
  });

  it('hasLongWord: слово длиннее колонки рядом со знаком на 320 — только у пары и конфиденциальности', () => {
    for (const t of ['Присоединиться к паре?', 'Данные и конфиденциальность']) expect(hasLongWord(t)).toBe(true);
    for (const t of ['Поддержать проект', 'Как удобнее общаться?', 'Открыть доступ терапевту?', 'Подключение уже есть',
      'Ссылка не действует', 'Есть другой терапевт', 'Доступ открыт', 'Важно знать', 'Всё по схеме']) {
      expect(hasLongWord(t)).toBe(false);
    }
  });

  it('joinLook: «Доступ открыт» — готово, пара — её вид, код не действует — устарело, иначе — терапевт', () => {
    expect(joinLook(false, 'ok', true)).toBe(JOIN_DONE_LOOK);
    expect(joinLook(true, 'unknown')).toBe('pair');
    expect(joinLook(false, 'invalid')).toBe(JOIN_STALE_LOOK);
    for (const s of ['ok', 'unknown', 'loading'] as const) expect(joinLook(false, s)).toBe('therapist');
  });

  it('смысл без цвета: шаги согласий и исходы несут только знак из словаря', () => {
    const looks = [...CONSENT_STEPS.map((s) => CONSENT_LOOK[s]), JOIN_DONE_LOOK, JOIN_STALE_LOOK];
    for (const look of looks) {
      expect(Object.keys(look).filter((k) => k !== 'sign')).toEqual([]);
      if (look.sign) expect(SIGN_KEYS).toContain(look.sign);
    }
    expect([CONSENT_LOOK.privacy.sign, CONSENT_LOOK.not_therapy.sign]).toEqual(['limits', 'check']);
  });

  it('alertParts: первая фраза — заголовок, остальное — текст; одна фраза — только заголовок', () => {
    expect(alertParts('Не получилось присоединиться. Проверь ссылку и попробуй ещё раз.'))
      .toEqual({ title: 'Не получилось присоединиться.', text: 'Проверь ссылку и попробуй ещё раз.' });
    expect(alertParts('Сервер не ответил. Повторить можно чуть позже'))
      .toEqual({ title: 'Сервер не ответил.', text: 'Повторить можно чуть позже' });
    expect(alertParts('Код не действует')).toEqual({ title: 'Код не действует' });
  });
});
