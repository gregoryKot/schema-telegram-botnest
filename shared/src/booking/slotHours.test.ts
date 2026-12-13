import { describe, it, expect } from 'vitest';
import { groupByLocalHour } from './slotHours';

const s = (startsAt: string) => ({ startsAt });
const view = (g: ReturnType<typeof groupByLocalHour<{ startsAt: string }>>) =>
  g.map((h) => [h.hour, h.slots.length]);

describe('groupByLocalHour', () => {
  it('шаг 15: четыре слота часа — одна группа, следующий час — другая', () => {
    const slots = ['07:00', '07:15', '07:30', '07:45', '08:00'].map((t) =>
      s(`2026-12-14T${t}:00Z`),
    );
    expect(view(groupByLocalHour(slots, 'Europe/Moscow'))).toEqual([
      ['10', 4],
      ['11', 1],
    ]);
  });

  it('час — в зоне посетителя, не в МСК; полчасовой сдвиг зоны режет час иначе', () => {
    const slots = [s('2026-12-14T07:00:00Z'), s('2026-12-14T07:30:00Z')];
    expect(view(groupByLocalHour(slots, 'Asia/Bangkok'))).toEqual([['14', 2]]);
    // Индия UTC+5:30: 12:30 и 13:00 — разные часы.
    expect(view(groupByLocalHour(slots, 'Asia/Kolkata'))).toEqual([
      ['12', 1],
      ['13', 1],
    ]);
  });

  it('слот ровно на границе часа открывает новый час', () => {
    const slots = [s('2026-12-14T07:45:00Z'), s('2026-12-14T08:00:00Z')];
    const g = groupByLocalHour(slots, 'Europe/Moscow');
    expect(view(g)).toEqual([
      ['10', 1],
      ['11', 1],
    ]);
    expect(g[1].key).toBe('2026-12-14T08:00:00Z');
  });

  it('перевод часов назад: повтор часа 02 — две группы, а не одна', () => {
    // Берлин, 25.10.2026: 03:00 CEST → 02:00 CET. 00:15Z = 02:15 CEST, 01:15Z = 02:15 CET.
    const slots = [s('2026-10-25T00:15:00Z'), s('2026-10-25T01:15:00Z')];
    expect(view(groupByLocalHour(slots, 'Europe/Berlin'))).toEqual([
      ['02', 1],
      ['02', 1],
    ]);
  });

  it('перевод вперёд: пропавший час не создаёт пустой группы', () => {
    // Берлин, 29.03.2026: 02:00 CET → 03:00 CEST. 00:45Z = 01:45, 01:00Z = 03:00.
    const slots = [s('2026-03-29T00:45:00Z'), s('2026-03-29T01:00:00Z')];
    expect(view(groupByLocalHour(slots, 'Europe/Berlin'))).toEqual([
      ['01', 1],
      ['03', 1],
    ]);
  });

  it('несортированный вход и пустой список', () => {
    const slots = [
      s('2026-12-14T08:15:00Z'),
      s('2026-12-14T07:00:00Z'),
      s('2026-12-14T08:00:00Z'),
    ];
    expect(view(groupByLocalHour(slots, 'Europe/Moscow'))).toEqual([
      ['10', 1],
      ['11', 2],
    ]);
    expect(groupByLocalHour([], 'Europe/Moscow')).toEqual([]);
  });
});
