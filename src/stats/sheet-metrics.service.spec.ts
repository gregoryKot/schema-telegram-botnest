import { SheetMetricsService } from './sheet-metrics.service';

describe('SheetMetricsService', () => {
  it('раскладывает события по пустым, заполненным и взятым из задания', async () => {
    const byFilter: Record<string, number> = {
      'filled:false': 5,
      'filled:true': 2,
      'place:task': 1,
      'place:assign': 3,
    };
    const count = jest.fn(
      ({
        where,
      }: {
        where: {
          name: string;
          meta: { path: string[]; equals: string | boolean };
        };
      }) =>
        Promise.resolve(
          where.name === 'sheet_download'
            ? byFilter[`${where.meta.path[0]}:${String(where.meta.equals)}`]
            : 0,
        ),
    );
    const s = new SheetMetricsService({ analyticsEvent: { count } } as never);
    await expect(s.getMetrics()).resolves.toEqual({
      blank30: 5,
      filled30: 2,
      forClient30: 4,
    });
  });
});
