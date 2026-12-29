// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { clientTabAccess, clientTabCounts, resolveClientTab, tabCountLabel, topTabList } from './clientTabModel';
import { topTabOf } from './clientTabRoute';
import type { ClientDetail } from './clientSheetTypes';

const offline = { offline: true } as ClientDetail['selectedClient'];
const online = { offline: false } as ClientDetail['selectedClient'];

describe('clientTabAccess', () => {
  it('с аккаунтом тест и записи есть всегда', () => {
    expect(clientTabAccess({ selectedClient: online })).toEqual({ test: true, notes: true });
  });

  it('без аккаунта и без данных — нет ни того, ни другого', () => {
    expect(clientTabAccess({ selectedClient: offline, clientData: null, clientDiary: [] })).toEqual({ test: false, notes: false });
  });

  it('данные важнее признака: результаты теста и записи открывают разделы', () => {
    const clientData = { ysqHistory: [{}] } as unknown as ClientDetail['clientData'];
    const clientModeNotesData = [{}] as ClientDetail['clientModeNotesData'];
    expect(clientTabAccess({ selectedClient: offline, clientData, clientModeNotesData })).toEqual({ test: true, notes: true });
  });
});

describe('resolveClientTab', () => {
  it('тест без доступа — в концептуализацию, записи — на «Обзор», остальное не трогаем', () => {
    const none = { test: false, notes: false };
    expect(resolveClientTab('ysq', none)).toBe('concept');
    expect(resolveClientTab('client_notes', none)).toBe('overview');
    expect(resolveClientTab('mode_map', none)).toBe('mode_map');
    expect(resolveClientTab('ysq', { test: true, notes: true })).toBe('ysq');
  });
});

describe('topTabOf', () => {
  it('концептуализация, план, карты и тест — внутри «Схем и плана»', () => {
    expect((['concept', 'plan', 'mode_map', 'ysq'] as const).map(topTabOf)).toEqual(['case', 'case', 'case', 'case']);
    expect(topTabOf('tasks')).toBe('tasks');
  });
});

describe('числа у вкладок', () => {
  const task = (done: boolean | null) => ({ done, createdAt: '2026-12-01', dueDate: null }) as unknown as ClientDetail['clientTasks'][number];
  const entry = (date: string) => ({ type: 'gratitude' as const, date, excerpt: '' });
  const notes = [{ date: '2026-12-17' }] as unknown as ClientDetail['notes'];

  it('открытые задания и записи с дня прошлой встречи', () => {
    const counts = clientTabCounts({ clientTasks: [task(null), task(true)], notes, clientDiary: [entry('2026-12-20'), entry('2026-12-01')] }, '2026-12-24');
    expect(counts).toEqual({ tasks: 1, client_notes: 1 });
  });

  it('встреч ещё не было — новых записей нет', () => {
    expect(clientTabCounts({ clientTasks: [], notes: [], clientDiary: [entry('2026-12-20')] }, '2026-12-24').client_notes).toBe(0);
  });

  it('ноль не показываем, больше 99 — «99+»', () => {
    expect([0, undefined, 7, 99, 100].map(tabCountLabel)).toEqual([null, null, 7, 99, '99+']);
  });
});

describe('topTabList', () => {
  it('пока карточка грузится, место чисел держится; плашка — только если число было в прошлый раз', () => {
    const bar = (x: number, t?: string) => ({ x, y: 0, w: t ? 60 : 9, h: 18, t });
    const head = { h: 1, b: [bar(0, 'Задания'), bar(70), bar(90, 'Записи'), bar(200, '⋯')] };
    localStorage.setItem('cabinet_shapes', JSON.stringify({ [window.location.pathname.replace(/\/$/, '')]: { w: window.innerWidth, h: 1, p: { head } } }));
    const tabs = topTabList({ selectedClient: null, clientData: null, clientDiary: [], clientSchemaNotesData: [], clientModeNotesData: [], clientTasks: [], notes: [], tabLoading: true });
    expect(tabs.map(t => [t.id, t.count])).toEqual([['overview', null], ['sessions', null], ['tasks', 'wait'], ['case', null], ['client_notes', 'hold']]);
    localStorage.clear();
  });
});

describe('topTabList при сбое карточки', () => {
  const base = { clientTasks: [], clientDiary: [], notes: [] };
  const counts = (extra: object) => Object.fromEntries(topTabList({ ...base, ...extra }).map((t) => [t.id, t.count]));

  it('место числа не пропадает: «—» у заданий и записей', () => {
    expect(counts({ loadFailed: true })).toMatchObject({ tasks: '—', client_notes: '—', overview: null });
  });
  it('без сбоя ноль не показывается', () => {
    expect(counts({})).toMatchObject({ tasks: 'hold', client_notes: 'hold', overview: null });
  });
});
