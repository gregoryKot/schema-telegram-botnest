import { describe, expect, it } from 'vitest';
import { sessionRelative } from './sessionRelative';

describe('sessionRelative', () => {
  const today = '2026-12-03';
  it.each([
    ['2026-12-03T07:00', 'сегодня'],
    ['2026-12-04T07:00', 'завтра'],
    ['2026-12-05', 'послезавтра'],
    ['2026-12-06T10:30', 'через 3 дня'],
    ['2026-12-08T10:30', 'через 5 дней'],
    ['2026-12-24T10:30', 'через 21 день'],
  ])('%s → %s', (at, expected) => {
    expect(sessionRelative(at, today)).toBe(expected);
  });

  it('прошедшая или нечитаемая дата — пусто', () => {
    expect(sessionRelative('2026-12-02T23:00', today)).toBe('');
    expect(sessionRelative('когда-нибудь', today)).toBe('');
  });
});
