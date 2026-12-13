import { describe, it, expect } from 'vitest';
import { dayPartOfHour, groupByDayPart } from './dayParts';
import { forEachTimeZone } from '../utils/timeZone.test-helpers';

const at = (iso: string) => ({ startsAt: iso });
const parts = (g: ReturnType<typeof groupByDayPart<{ startsAt: string }>>) =>
  g.map((x) => [x.part, x.slots.map((s) => s.startsAt.slice(11, 16))]);

describe('dayPartOfHour', () => {
  it('граница 12:00 и 17:00 — начало следующей части', () => {
    expect([0, 11, 12, 16, 17, 23].map(dayPartOfHour)).toEqual([
      'morning',
      'morning',
      'day',
      'day',
      'evening',
      'evening',
    ]);
  });
});

describe('groupByDayPart', () => {
  // МСК = UTC+3: 08:45Z → 11:45, 09:00Z → 12:00, 13:45Z → 16:45, 14:00Z → 17:00.
  const slots = [
    '2026-12-14T14:00:00Z',
    '2026-12-14T08:45:00Z',
    '2026-12-14T13:45:00Z',
    '2026-12-14T09:00:00Z',
  ].map(at);

  it('делит по часу в зоне посетителя, не по UTC и не по зоне машины', () => {
    forEachTimeZone(() => {
      expect(parts(groupByDayPart(slots, 'Europe/Moscow'))).toEqual([
        ['morning', ['08:45']],
        ['day', ['09:00', '13:45']],
        ['evening', ['14:00']],
      ]);
    });
  });

  it('пустая часть дня не возвращается; другая зона — другие части', () => {
    // Лос-Анджелес = UTC−8: все четыре слота — до 07:00 утра.
    expect(
      groupByDayPart(slots, 'America/Los_Angeles').map((g) => g.part),
    ).toEqual(['morning']);
    expect(groupByDayPart([], 'Europe/Moscow')).toEqual([]);
  });
});
