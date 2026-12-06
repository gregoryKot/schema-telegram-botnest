import { describe, it, expect } from 'vitest';
import type { TherapistNote } from '../../../../shared/src/apiTypes';
import type { PlanItem } from '../../../../shared/src/therapy/plan/planItem';
import { indexShift, isLongNote, isOverviewEmpty, latestNote, overviewPathText, pastLabel, pictureHasRows, planBlock } from './overviewWorkModel';
import type { TherapyPath } from '../../../../shared/src/therapy/path/pathModel';

const today = '2026-12-03';
const note = (id: number, date: string, createdAt = `${date}T10:00:00Z`) => ({ id, date, createdAt, text: '' }) as unknown as TherapistNote;
const item = (id: number, status: PlanItem['status']) => ({ id, status, text: `п${id}` }) as unknown as PlanItem;

describe('pastLabel', () => {
  it.each([
    ['2026-12-03', 'сегодня'],
    ['2026-12-02', 'вчера'],
    ['2026-12-01', '2 дня назад'],
    ['2026-11-28', '5 дней назад'],
    ['2026-11-27', '6 дней назад'],
    ['2026-11-26', 'неделю назад'],
    ['2026-11-19', '2 недели назад'],
    ['2026-11-05', '4 недели назад'],
    ['2026-11-03', 'месяц назад'],
    ['2026-10-03', '2 месяца назад'],
    ['2026-07-03', '5 месяцев назад'],
    ['2025-12-03', 'год назад'],
    ['2023-12-03', '3 года назад'],
    ['2021-12-03', '5 лет назад'],
    ['2026-12-04', ''],
    ['мусор', ''],
  ])('%s → «%s»', (day, label) => expect(pastLabel(day, today)).toBe(label));
});

describe('latestNote', () => {
  it('самая поздняя по дате, при равенстве — по времени создания; порядок массива не важен', () => {
    expect(latestNote([note(1, '2026-10-03'), note(2, '2026-11-01'), note(3, '2026-11-01', '2026-11-01T12:00:00Z')])!.id).toBe(3);
    expect(latestNote([])).toBeNull();
  });
});

describe('isLongNote', () => {
  it('короткая — нет; восемь строк — нет; девять переносов или длинный абзац — да', () => {
    expect(isLongNote('Коротко')).toBe(false);
    expect(isLongNote(Array(8).fill('строка').join('\n'))).toBe(false);
    expect(isLongNote(Array(9).fill('строка').join('\n'))).toBe(true);
    expect(isLongNote('а'.repeat(70 * 9))).toBe(true);
  });
});

describe('planBlock', () => {
  it('сбой и загрузка — особые виды (блока нет)', () => {
    expect(planBlock(null, true).kind).toBe('failed');
    expect(planBlock(null, false).kind).toBe('pending');
  });
  it('пунктов нет или все сняты — «плана нет»', () => {
    expect(planBlock([], false).kind).toBe('empty');
    expect(planBlock([item(1, 'dropped')], false).kind).toBe('empty');
  });
  it('есть, но не активные — блока нет', () => expect(planBlock([item(1, 'planned'), item(2, 'done')], false).kind).toBe('idle'));
  it('активные — до трёх, порядок сохраняется', () => {
    const b = planBlock([1, 2, 3, 4].map((i) => item(i, 'active')).concat(item(5, 'planned')), false);
    expect(b.kind === 'active' && b.items.map((i) => i.id)).toEqual([1, 2, 3]);
  });
});

describe('indexShift', () => {
  const h = (rows: [string, number | null][]) => rows.map(([date, index]) => ({ date, index }));
  const hist = h([['2026-12-03', 7], ['2026-12-02', null], ['2026-11-20', 6], ['2026-11-01', 4]]);
  it('вся история: самый ранний → самый поздний оценённый день', () => expect(indexShift(hist, null)).toEqual({ from: 4, to: 7 }));
  it('с даты заметки: старше — отброшено, день заметки включён', () => {
    expect(indexShift(hist, '2026-11-20')).toEqual({ from: 6, to: 7 });
  });
  it('один день или пусто — null', () => {
    expect(indexShift(hist, '2026-12-03')).toBeNull();
    expect(indexShift([], null)).toBeNull();
    expect(indexShift(h([['2026-12-03', null], ['2026-12-02', 5]]), null)).toBeNull();
  });
});

describe('isOverviewEmpty', () => {
  const base = { goals: false, schemas: 0, modes: 0, notes: 0, diary: 0, tasks: 0, plan: { kind: 'empty' } as const };
  it('пуста, когда нет ничего и план известен пустым или не загрузился', () => {
    expect(isOverviewEmpty(base)).toBe(true);
    expect(isOverviewEmpty({ ...base, plan: { kind: 'failed' } })).toBe(true);
  });
  it('план ещё грузится или есть что-то одно — не пуста', () => {
    expect(isOverviewEmpty({ ...base, plan: { kind: 'pending' } })).toBe(false);
    expect(isOverviewEmpty({ ...base, plan: { kind: 'idle' } })).toBe(false);
    for (const k of ['goals', 'schemas', 'modes', 'notes', 'diary', 'tasks'] as const) {
      expect(isOverviewEmpty({ ...base, [k]: k === 'goals' ? true : 1 })).toBe(false);
    }
  });
});

describe('pictureHasRows', () => {
  it('схемы, режимы, активный план или «плана нет» — строки есть; остальное — нет', () => {
    expect(pictureHasRows(1, 0, { kind: 'pending' })).toBe(true);
    expect(pictureHasRows(0, 2, { kind: 'failed' })).toBe(true);
    expect(pictureHasRows(0, 0, { kind: 'empty' })).toBe(true);
    expect(pictureHasRows(0, 0, planBlock([item(1, 'active')], false))).toBe(true);
    for (const kind of ['pending', 'failed', 'idle'] as const) expect(pictureHasRows(0, 0, { kind })).toBe(false);
    expect(pictureHasRows(0, 0, { kind: 'idle' }, 'Фаза 1 · 1-я неделя')).toBe(true);
  });
});

describe('overviewPathText', () => {
  const ph = (weeks: number | null, startedAt: string | null, endedAt: string | null = null) =>
    ({ weeks, startedAt, endedAt }) as TherapyPath['phases'][number];
  const pathOf = (startDate: string, phases: TherapyPath['phases']) => ({ startDate, phases }) as TherapyPath;
  it('идёт вторая фаза — номер фазы и неделя из срока пути', () => {
    const p = pathOf('2026-09-01', [ph(8, '2026-09-01', '2026-10-27'), ph(32, '2026-10-27')]);
    expect(overviewPathText(p, '2026-12-01')).toBe('Фаза 2 · 14-я неделя из 40');
  });
  it('у фазы нет срока — неделя без «из N»; ни одна фаза не идёт — только неделя', () => {
    expect(overviewPathText(pathOf('2026-09-01', [ph(null, '2026-09-01')]), '2026-09-08')).toBe('Фаза 1 · 2-я неделя');
    expect(overviewPathText(pathOf('2026-09-01', [ph(4, null)]), '2026-09-01')).toBe('1-я неделя из 4');
  });
  it('пути нет, грузится или старт впереди — строки нет', () => {
    expect(overviewPathText(null, '2026-09-01')).toBeNull();
    expect(overviewPathText(undefined, '2026-09-01')).toBeNull();
    expect(overviewPathText(pathOf('2026-09-10', [ph(4, null)]), '2026-09-01')).toBeNull();
  });
});
