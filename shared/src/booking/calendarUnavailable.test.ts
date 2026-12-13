import { describe, it, expect } from 'vitest';
import { isCalendarUnavailable } from './calendarUnavailable';

describe('isCalendarUnavailable', () => {
  it('503 с reason CALENDAR_UNAVAILABLE — да', () => {
    expect(
      isCalendarUnavailable({ status: 503, reason: 'CALENDAR_UNAVAILABLE' }),
    ).toBe(true);
  });

  it('другой 503, другой статус с тем же reason, не объект — нет', () => {
    expect(isCalendarUnavailable({ status: 503 })).toBe(false);
    expect(
      isCalendarUnavailable({ status: 409, reason: 'CALENDAR_UNAVAILABLE' }),
    ).toBe(false);
    expect(isCalendarUnavailable(new Error('network'))).toBe(false);
    expect(isCalendarUnavailable(null)).toBe(false);
  });
});
