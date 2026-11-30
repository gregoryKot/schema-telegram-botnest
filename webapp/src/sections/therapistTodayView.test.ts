import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { localDateStr } from '../../../shared/src/utils/format';
import type { TherapyClientSummary } from '../api';
import { countItems, focusSession } from './therapistTodayView';

// Встречи — момент в зоне терапевта (datetime-local); «сейчас» строится из тех же локальных часов.
const NOW = new Date('2026-10-15T12:00:00Z');
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(NOW); });
afterEach(() => vi.useRealTimers());

const at = (h: number) => { const d = new Date(NOW); d.setHours(h, 0, 0, 0); return d; };
const today = () => localDateStr(NOW);

function c(id: number, nextSession: string | null): TherapyClientSummary {
  return {
    telegramId: id as TherapyClientSummary['telegramId'], name: `К${id}`, clientAlias: null, streak: 0,
    lastActiveDate: null, todayIndex: null, recentIndexHistory: [],
    relationCreatedAt: '2026-01-01T00:00:00Z', therapyStartDate: null,
    nextSession, meetingDays: [], schemaIds: [],
  };
}

describe('countItems', () => {
  it('нулевые сессии и внимание не выводятся, «из N активны» — только при клиентах в приложении', () => {
    expect(countItems({ sessions: 0, active: 0, total: 0, attention: 0 })).toEqual([]);
    expect(countItems({ sessions: 0, active: 0, total: 3, attention: 0 }).map(i => i.key)).toEqual(['active']);
    expect(countItems({ sessions: 2, active: 1, total: 3, attention: 1 }).map(i => i.key)).toEqual(['sessions', 'active', 'attention']);
  });
  it('склонение и предупреждающий цвет только у «внимания»', () => {
    const items = countItems({ sessions: 5, active: 1, total: 3, attention: 2 });
    expect(items[0].text).toBe('сессий');
    expect(items[2]).toMatchObject({ text: 'требуют внимания', short: 'внимание', warn: true });
    expect(items.filter(i => i.warn)).toHaveLength(1);
  });
});

describe('focusSession', () => {
  const list = () => [c(1, `${today()}T09:00`), c(2, `${today()}T14:00`), c(3, `${today()}T18:00`)];
  it('ближайшая ещё не прошедшая: до всех — первая, посреди дня — следующая', () => {
    expect(focusSession(list(), at(8))?.telegramId).toBe(1);
    expect(focusSession(list(), at(10))?.telegramId).toBe(2);
  });
  it('сессия, идущая в эту минуту, ещё впереди; все прошли — последняя', () => {
    expect(focusSession(list(), at(14))?.telegramId).toBe(2);
    expect(focusSession(list(), at(20))?.telegramId).toBe(3);
  });
  it('пусто — null', () => {
    expect(focusSession([], at(10))).toBeNull();
  });
});
