// Смысл окон входа: исход приглашения берёт знак из словаря.
import { describe, it, expect } from 'vitest';
import { ENTITY_LOOK, OUTCOME_LOOK } from '../../../../shared/src/theme/entityLook';
import { alertParts, joinSign } from './entryLook';

describe('entryLook', () => {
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
