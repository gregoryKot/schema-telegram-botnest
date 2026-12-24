import {
  CALENDAR_FRESH_MS,
  CalendarUnavailableException,
  isFreshRead,
  readFailureImpact,
} from './calendar-unavailable';
import { CALENDAR_UNAVAILABLE } from '../../shared/src/booking/calendarUnavailable';

const NOW = 1_000_000_000;

describe('isFreshRead', () => {
  it('чтения не было — не свежее', () => {
    expect(isFreshRead(null, null, NOW)).toBe(false);
  });

  it('после удачного чтения был сбой — не свежее', () => {
    expect(isFreshRead(NOW - 1000, NOW - 500, NOW)).toBe(false);
  });

  it('удачное чтение старше порога — не свежее', () => {
    expect(isFreshRead(NOW - CALENDAR_FRESH_MS - 1, null, NOW)).toBe(false);
  });

  it('недавнее удачное чтение — свежее', () => {
    expect(isFreshRead(NOW - 1000, null, NOW)).toBe(true);
  });

  it('сбой раньше удачного чтения — свежее', () => {
    expect(isFreshRead(NOW - 1000, NOW - 5000, NOW)).toBe(true);
  });
});

describe('CalendarUnavailableException', () => {
  it('статус 503 и машинный reason в теле', () => {
    const e = new CalendarUnavailableException();
    expect(e.getStatus()).toBe(503);
    expect(e.getResponse()).toEqual({
      statusCode: 503,
      message: 'Calendar unavailable',
      reason: CALENDAR_UNAVAILABLE,
    });
  });
});

describe('readFailureImpact', () => {
  it('блокировка слотов включена — слоты скрыты, запись закрыта', () => {
    expect(readFailureImpact({ CALENDAR_BLOCK_SLOTS: 'true' })).toContain(
      'запись через сайт закрыта',
    );
  });

  it('блокировка выключена — слоты показываются без учёта встреч', () => {
    expect(readFailureImpact({})).toContain('БЕЗ учёта личных встреч');
  });
});
