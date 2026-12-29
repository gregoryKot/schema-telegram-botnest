// Смысл окон входа: исход приглашения берёт знак из словаря.
import { describe, it, expect } from 'vitest';
import { ENTITY_LOOK, OUTCOME_LOOK } from '../../../../shared/src/theme/entityLook';
import { alertParts, hasLongWord, joinSign } from './entryLook';

describe('entryLook', () => {
  it('hasLongWord: слово длиннее колонки рядом со знаком на 320 — только у пары и конфиденциальности', () => {
    for (const t of ['Присоединиться к паре?', 'Данные и конфиденциальность']) expect(hasLongWord(t)).toBe(true);
    for (const t of ['Поддержать проект', 'Как удобнее общаться?', 'Открыть доступ терапевту?', 'Подключение уже есть',
      'Ссылка не действует', 'Есть другой терапевт', 'Доступ открыт', 'Важно знать', 'Всё по схеме']) {
      expect(hasLongWord(t)).toBe(false);
    }
  });

  it('joinSign: пара — её знак, код не действует — устарело, иначе — терапевт', () => {
    expect(joinSign(true, 'unknown')).toBe(ENTITY_LOOK.pair.sign);
    expect(joinSign(false, 'invalid')).toBe(OUTCOME_LOOK.wait.sign);
    for (const s of ['ok', 'unknown', 'loading'] as const) expect(joinSign(false, s)).toBe(ENTITY_LOOK.therapist.sign);
  });

  it('alertParts: первая фраза — заголовок, остальное — текст; одна фраза — только заголовок', () => {
    expect(alertParts('Не получилось присоединиться. Проверь ссылку и попробуй ещё раз.'))
      .toEqual({ title: 'Не получилось присоединиться.', text: 'Проверь ссылку и попробуй ещё раз.' });
    expect(alertParts('Сервер не ответил. Повторить можно чуть позже'))
      .toEqual({ title: 'Сервер не ответил.', text: 'Повторить можно чуть позже' });
    expect(alertParts('Код не действует')).toEqual({ title: 'Код не действует' });
  });
});
