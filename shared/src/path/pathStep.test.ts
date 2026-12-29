import { describe, it, expect } from 'vitest';
import { pathFacts, pathStep, type PathFacts } from './pathStep';
import { NEED_NAMES, NEED_NAMES_GEN } from '../needs/needNames';

const NONE: PathFacts = {
  planSaved: false,
  trackerDays: 0,
  cases: 0,
  selfAnswers: 0,
  firstDay: null,
  today: '2026-12-28',
};
const step = (f: Partial<PathFacts>) => pathStep({ ...NONE, ...f });

describe('pathStep — шаг из реальных данных', () => {
  it('пусто и два дня трекера — шаг 1; три дня — шаг 2', () => {
    expect(step({})).toBe(1);
    expect(step({ trackerDays: 2 })).toBe(1);
    expect(step({ trackerDays: 3 })).toBe(2);
  });

  it('разбор — шаг 3, ответ себе — шаг 4', () => {
    expect(step({ cases: 1 })).toBe(3);
    expect(step({ cases: 1, selfAnswers: 1 })).toBe(4);
  });

  it('шаг 5: разборов ≥5, ответов ≥3 и три недели с первой записи — все три сразу', () => {
    const full = { cases: 5, selfAnswers: 3, firstDay: '2026-12-07' };
    expect(step(full)).toBe(5);
    expect(step({ ...full, firstDay: '2026-12-08' })).toBe(4);
    expect(step({ ...full, cases: 4 })).toBe(4);
    expect(step({ ...full, selfAnswers: 2 })).toBe(4);
  });

  it('сохранённый план — шаги пройдены при любых цифрах', () => {
    expect(step({ planSaved: true })).toBe('done');
  });
});

describe('pathFacts — факты из «Моего пути»', () => {
  const journey = {
    counts: { trackerDays: 2, cases: 1, selfAnswers: 4 } as never,
    items: [
      { type: 'case', at: '2026-12-20T10:00:00.000Z' },
      { type: 'tracker_day', at: '2026-12-01' },
    ],
  };

  it('первый день — самый ранний, ответы себе — серверный счётчик', () => {
    const f = pathFacts({ journey, today: '2026-12-28' });
    expect(f).toMatchObject({
      firstDay: '2026-12-01',
      selfAnswers: 4,
      cases: 1,
      trackerDays: 2,
      planSaved: false,
    });
  });

  it('разобранные моменты всего дневника перекрывают разборы из ленты, даже ноль', () => {
    const of = (moments: number) =>
      pathFacts({
        journey: { ...journey, counts: { cases: 1, moments } as never },
        today: '2026-12-28',
      }).cases;
    expect(of(4)).toBe(4);
    expect(of(0)).toBe(0);
  });

  it('сохранённый план берётся из серверного счётчика', () => {
    const saved = { ...journey, counts: { hardDayPlan: true } as never };
    expect(pathFacts({ journey: saved, today: '2026-12-28' }).planSaved).toBe(
      true,
    );
  });

  it('сегодняшняя отметка добавляется, только если сервер её ещё не считал', () => {
    const base = { today: '2026-12-28', todayMarked: true };
    expect(pathFacts({ ...base, journey }).trackerDays).toBe(3);
    const counted = {
      ...journey,
      items: [{ type: 'tracker_day', at: '2026-12-28' }],
    };
    expect(pathFacts({ ...base, journey: counted }).trackerDays).toBe(2);
    expect(pathFacts({ ...base, journey: counted }).trackedToday).toBe(true);
    expect(pathFacts({ journey, today: '2026-12-28' }).trackedToday).toBe(
      false,
    );
  });
});

describe('родительный падеж потребностей', () => {
  it('есть у каждой из пяти', () => {
    expect(Object.keys(NEED_NAMES_GEN).sort()).toEqual(
      Object.keys(NEED_NAMES).sort(),
    );
  });
});
