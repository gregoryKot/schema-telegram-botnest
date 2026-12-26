import { formatSheetMetrics } from './sheet-metrics.format';

describe('formatSheetMetrics', () => {
  it('пустая БД — фраза, а не нули', () => {
    const t = formatSheetMetrics({ blank30: 0, filled30: 0, forClient30: 0 });
    expect(t).toContain('никто не скачивал');
    expect(t).not.toMatch(/\b0\b|NaN|undefined/);
  });

  it('считает всё вместе и раздельно', () => {
    const t = formatSheetMetrics({ blank30: 3, filled30: 1, forClient30: 2 });
    expect(t).toContain('4 листа: пустых 3, с ответами 1');
    expect(t).toContain('Из карточки задания: 2');
  });
});
