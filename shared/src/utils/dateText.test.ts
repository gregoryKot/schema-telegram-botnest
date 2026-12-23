import { describe, expect, it } from 'vitest';
import {
  MONTHS_GENITIVE,
  MONTHS_NOMINATIVE,
  MONTHS_SHORT,
  MONTHS_SHORT_NOMINATIVE,
  formatClock,
  formatMoment,
} from './dateText';

// Полдень UTC: календарные части не зависят от зоны машины только с timeZone.
const at = new Date('2026-04-07T12:05:00Z');
const utc = { timeZone: 'UTC' } as const;

describe('formatMoment', () => {
  it('короткий месяц — с точкой, как у Intl', () => {
    expect(formatMoment(at, { ...utc, day: 'numeric', month: 'short' })).toBe(
      '7 апр.',
    );
    expect(
      formatMoment(at, { ...utc, day: 'numeric', month: 'short' }, 'ru'),
    ).toBe('7 апр.');
  });
  it('полный месяц, год, день недели', () => {
    expect(
      formatMoment(at, {
        ...utc,
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    ).toBe('7 апреля 2026 г.');
    expect(formatMoment(at, { ...utc, weekday: 'long' })).toBe('вторник');
    expect(
      formatMoment(at, {
        ...utc,
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }),
    ).toBe('вт, 7 апр.');
  });
  it('без полей даты — числовая дата', () => {
    expect(formatMoment(at, utc)).toBe('07.04.2026');
    expect(formatMoment(at.getTime(), utc, 'ru')).toBe('07.04.2026');
  });
  it('нечитаемый момент не бросает', () => {
    expect(formatMoment(new Date('мусор'))).toBe('Invalid Date');
  });
  it('календарный день (полночь UTC) не уезжает в UTC', () => {
    expect(
      formatMoment(new Date('2026-07-14T00:00:00Z'), {
        ...utc,
        day: 'numeric',
        month: 'long',
      }),
    ).toBe('14 июля');
  });
});

describe('formatClock', () => {
  it('часы и минуты в заданной зоне', () => {
    expect(formatClock(at, 'Europe/Moscow')).toBe('15:05');
    expect(formatClock(at, 'UTC', 'ru')).toBe('12:05');
  });
});

describe('названия месяцев', () => {
  it('по двенадцать, май различается по падежу', () => {
    for (const list of [
      MONTHS_SHORT,
      MONTHS_SHORT_NOMINATIVE,
      MONTHS_GENITIVE,
      MONTHS_NOMINATIVE,
    ]) {
      expect(list).toHaveLength(12);
    }
    expect([
      MONTHS_SHORT[4],
      MONTHS_SHORT_NOMINATIVE[4],
      MONTHS_GENITIVE[4],
      MONTHS_NOMINATIVE[4],
    ]).toEqual(['мая', 'май', 'мая', 'май']);
  });
});
