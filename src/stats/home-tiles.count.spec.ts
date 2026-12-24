// Счётчики главной из одного разреза по meta: пары, сумма по второму полю,
// пропуски по шагам. Строки отдаёт мок $queryRaw — сам SQL проверяет
// test/raw-sql-live-meta-breakdown.e2e-spec.ts.
import {
  countDiaryQuickSaves,
  countDoneNextSteps,
  countHomeTiles,
} from './home-tiles.count';
import { HOME_TILES } from '../analytics/home-events.constants';
import { countFirstTour } from './first-tour.count';

const prismaWith = (rows: Array<{ a: string; b: string | null; c: bigint }>) =>
  ({ $queryRaw: jest.fn().mockResolvedValue(rows) }) as never;

describe('счётчики главной через metaBreakdown', () => {
  it('плитки: строка на каждую плитку реестра, нет нажатий — 0', async () => {
    const res = await countHomeTiles(
      prismaWith([{ a: 'diary', b: 'diary', c: 7n }]),
      new Date(),
    );
    expect(res).toHaveLength(HOME_TILES.length);
    expect(res).toContainEqual({ tile: 'diary', count: 7 });
    expect(res).toContainEqual({ tile: 'case', count: 0 });
  });

  it('дневник: теги суммируются по detailed, detailed — только true', async () => {
    const res = await countDiaryQuickSaves(
      prismaWith([
        { a: 'thought', b: 'true', c: 2n },
        { a: 'thought', b: 'false', c: 3n },
        { a: 'mode', b: 'true', c: 1n },
      ]),
      new Date(),
    );
    expect(res.byTag).toContainEqual({ tag: 'thought', count: 5 });
    expect(res.byTag).toContainEqual({ tag: 'gratitude', count: 0 });
    expect(res.detailed).toBe(3);
  });

  it('«Что дальше»: счёт по паре from→to', async () => {
    const res = await countDoneNextSteps(
      prismaWith([{ a: 'diary', b: 'mode', c: 4n }]),
      new Date(),
    );
    expect(res).toContainEqual({ from: 'diary', to: 'mode', count: 4 });
    expect(res).toContainEqual({ from: 'tracker', to: 'mode', count: 0 });
  });

  it('подсказка первого входа: показы, прохождения, пропуски по числовому шагу', async () => {
    const res = await countFirstTour(
      prismaWith([
        { a: 'shown', b: null, c: 10n },
        { a: 'done', b: null, c: 6n },
        { a: 'skip', b: '2', c: 3n },
      ]),
      new Date(),
    );
    expect(res).toEqual({ shown: 10, done: 6, skipByStep: [0, 3, 0, 0] });
  });
});
