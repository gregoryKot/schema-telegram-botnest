import { dayOfWeekExtremes } from './day-of-week-extremes';

// Пн 2026-11-02, Вт 11-03, Ср 11-04; вторая неделя +7.
const day = (date: string, vals: number[]) =>
  vals.map((value) => ({ date, value }));

describe('dayOfWeekExtremes', () => {
  it('день с 2 оценками «5» не хуже дня с 5 оценками «4» (среднее, не сумма)', () => {
    const rows = [
      ...day('2026-11-02', [5, 5]),
      ...day('2026-11-09', [5, 5]),
      ...day('2026-11-03', [4, 4, 4, 4, 4]),
      ...day('2026-11-10', [4, 4, 4, 4, 4]),
      ...day('2026-11-04', [3, 3, 3]),
      ...day('2026-11-11', [3, 3, 3]),
    ];
    expect(dayOfWeekExtremes(rows)).toEqual({
      best: 'понедельник',
      worst: 'среда',
    });
  });

  it('мало данных — вывода нет', () => {
    expect(dayOfWeekExtremes([])).toEqual({ best: null, worst: null });
    // по одному дню на день недели — не вывод
    const once = [
      ...day('2026-11-02', [5]),
      ...day('2026-11-03', [4]),
      ...day('2026-11-04', [3]),
    ];
    expect(dayOfWeekExtremes(once)).toEqual({ best: null, worst: null });
  });
});
