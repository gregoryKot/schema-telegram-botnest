import { describe, expect, it } from 'vitest';
import { pathNeed, pathSummary, pathWeeks } from './pathScreen';
import type { PathFacts } from './pathStep';

const NONE: PathFacts = {
  planSaved: false,
  trackerDays: 0,
  cases: 0,
  selfAnswers: 0,
  firstDay: null,
  today: '2026-12-28',
};

describe('pathSummary — что уже сделано', () => {
  it('три недели словами, числа склоняются, нулей нет', () => {
    expect(
      pathSummary({
        ...NONE,
        cases: 8,
        selfAnswers: 6,
        firstDay: '2026-12-07',
      }),
    ).toBe('8 разобранных моментов · 6 ответов себе · три недели');
    expect(pathSummary({ ...NONE, cases: 1, selfAnswers: 2 })).toBe(
      '1 разобранный момент · 2 ответа себе',
    );
    expect(pathSummary(NONE)).toBe('');
    expect(pathSummary({ ...NONE, firstDay: '2026-11-16' })).toBe('6 недель');
  });

  it('неполная неделя не считается', () => {
    expect(pathWeeks({ firstDay: '2026-12-22', today: '2026-12-28' })).toBe(0);
    expect(pathWeeks({ firstDay: '2026-12-21', today: '2026-12-28' })).toBe(1);
  });
});

describe('pathNeed — что нужно на шаге и куда ведёт кнопка', () => {
  it('первые три шага ведут в трекер, разбор и карту', () => {
    expect(pathNeed(1, { ...NONE, trackerDays: 1 })).toMatchObject({
      action: 'tracker',
      hint: expect.stringContaining('1 из 3'),
    });
    expect(pathNeed(2, NONE).action).toBe('case');
    expect(pathNeed(3, NONE).action).toBe('map');
    // У Критика и детской части на карте своя кнопка — подсказка называет обе.
    expect(pathNeed(3, NONE).hint).toContain('«Поддержать себя»');
  });

  it('сегодня уже отмечено — кнопка не зовёт отмечать второй раз', () => {
    const f = { ...NONE, trackerDays: 1 };
    expect(pathNeed(1, f).button).toBe('Отметить трекер');
    const again = pathNeed(1, { ...f, trackedToday: true });
    expect(again.button).toBe('Посмотреть сегодня');
    expect(again.hint).toContain('следующая — завтра');
  });

  it('на четвёртом кнопка ведёт туда, где не хватает', () => {
    const f = { ...NONE, cases: 5, selfAnswers: 1, firstDay: '2026-12-21' };
    expect(pathNeed(4, f).action).toBe('map');
    expect(pathNeed(4, f).hint).toContain('ответов себе: 1 из 3');
    // «Разборы» в ленте считают только разборы — у счётчика пути другое слово.
    expect(pathNeed(4, f).hint).toContain('Разобранных моментов: 5 из 5');
    expect(pathNeed(4, { ...f, cases: 2 }).action).toBe('case');
    expect(pathNeed(4, { ...f, selfAnswers: 9 }).action).toBe('case');
  });
});
