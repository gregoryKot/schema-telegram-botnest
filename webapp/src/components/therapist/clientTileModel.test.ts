import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TherapyClientSummary } from '../../api';
import { clientState, clientStateHue, CLIENT_STATE_HUE, CLIENT_STATE_LEGEND } from './clientStateLook';
import { sessionPast, tileLine, tileWhen, todayRest } from './clientTileModel';

const TODAY = '2026-12-04'; // пятница, местный день терапевта

function client(over: Partial<TherapyClientSummary>): TherapyClientSummary {
  return {
    telegramId: 1, urlCode: 'aaaaaaab', name: 'Анна', clientAlias: null, streak: 0, lastActiveDate: '2026-12-03', daysSinceActive: 1,
    todayIndex: null, recentIndexHistory: [], relationCreatedAt: '2026-01-01', therapyStartDate: null,
    nextSession: null, meetingDays: [], schemaIds: [], ...over,
  };
}
const silent = (n: number | null, over: Partial<TherapyClientSummary> = {}) =>
  client({ lastActiveDate: n == null ? null : '2026-11-25', daysSinceActive: n, ...over });
const offline = (over: Partial<TherapyClientSummary> = {}) => client({ telegramId: -5, urlCode: 'nnnnnnnf', offline: true, ...over });

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 11, 4, 9, 0)); });
afterEach(() => { vi.useRealTimers(); });

describe('состояние клиента → оттенок плитки', () => {
  it('без приложения → требует внимания → встреча сегодня → в ритме', () => {
    expect(clientState(offline({ nextSession: `${TODAY}T19:00` }))).toBe('offline');
    expect(clientState(silent(9, { nextSession: `${TODAY}T12:00` }))).toBe('attention');
    expect(clientState(client({ nextSession: `${TODAY}T11:00` }))).toBe('today');
    expect(clientState(client({ nextSession: '2026-12-09T16:00' }))).toBe('rhythm');
  });
  it('оттенки: роза 25, небо 240, мох 145, солома 85; легенда — все четыре состояния', () => {
    expect(clientStateHue(silent(4))).toBe(25);
    expect(clientStateHue(offline())).toBe(85);
    expect(CLIENT_STATE_LEGEND.map((l) => l.state).sort()).toEqual(Object.keys(CLIENT_STATE_HUE).sort());
  });
});

describe('строка плитки', () => {
  it('встреча: сегодня со временем, дата со временем, дни недели, нет встреч', () => {
    expect(tileWhen(client({ nextSession: `${TODAY}T11:00` }), TODAY)).toBe('Сегодня, 11:00');
    expect(tileWhen(client({ nextSession: '2026-12-09T16:00' }), TODAY)).toBe('Ср 9 дек, 16:00');
    expect(tileWhen(client({ meetingDays: [4, 2] }), TODAY)).toBe('по Вт, Чт');
    expect(tileLine(client({}), TODAY)).toEqual({ alert: null, when: 'Встреча не назначена' });
  });
  it('молчащий: сначала сколько молчит, встреча — со строчной; без встречи — одно молчание', () => {
    expect(tileLine(silent(9, { nextSession: '2026-12-07T12:00' }), TODAY)).toEqual({ alert: 'Не заходит 9\u00a0дней', when: 'пн 7 дек, 12:00' });
    expect(tileLine(silent(null), TODAY)).toEqual({ alert: 'Отметок пока нет', when: null });
    expect(tileLine(silent(3), TODAY).alert).toBe('Не заходит 3\u00a0дня');
  });
});

describe('«Сегодня»', () => {
  it('«Остальные клиенты» — без сессий сегодня и без требующих внимания; офлайн без встречи остаётся', () => {
    const anna = client({ nextSession: `${TODAY}T11:00` });
    const olga = silent(9);
    const dima = client({ telegramId: 2, urlCode: 'aaaaaaac', nextSession: '2026-12-09T16:00' });
    const sergey = offline();
    expect(todayRest([anna, olga, dima, sergey])).toEqual([dima, sergey]);
  });
  it('сессия прошла через час после начала', () => {
    expect(sessionPast('11:00', '11:59')).toBe(false);
    expect(sessionPast('11:00', '12:00')).toBe(true);
    expect(sessionPast('', '23:00')).toBe(false);
  });
});
