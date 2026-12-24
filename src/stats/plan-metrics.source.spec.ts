import { formatPlanSources, renderPlanBlock } from './plan-metrics.source';
import type { PlanSourceCounts } from './plan-metrics.source';

const zero: PlanSourceCounts = {
  mode: 0,
  schema: 0,
  technique: 0,
  concern: 0,
  need: 0,
  phase: 0,
  practice: 0,
};

describe('formatPlanSources', () => {
  it('пустая БД — пустая строка', () => {
    expect(formatPlanSources(zero)).toBe('');
  });

  it('перечисляет только разделы с добавлениями, простым языком', () => {
    expect(formatPlanSources({ ...zero, mode: 4, phase: 1, practice: 2 })).toBe(
      'Из каких разделов справочника добавляют в план: режимы — 4, этапы пути — 1, «Для терапевта» — 2',
    );
  });
});

describe('renderPlanBlock', () => {
  it('на пустой БД блок не ломается и без разбивки', async () => {
    const prisma = {
      analyticsEvent: { count: jest.fn().mockResolvedValue(0) },
    };
    const text = await renderPlanBlock(
      {
        added30: 0,
        fromGuide30: 0,
        therapists30: 0,
        active30: 0,
        done30: 0,
      },
      prisma as never,
    );
    expect(text).toContain('Пока никто из терапевтов');
    expect(text).not.toContain('Из каких разделов');
  });
});
