import { foldConceptConflicts } from './merge-concept-fold';

const S = 1n;
const T = 2n;
const X = 3n;

describe('foldConceptConflicts (Т6в)', () => {
  it('концептуализация source по тому же клиенту ложится снимком в history target', async () => {
    const srcRow = {
      id: 10,
      therapistId: S,
      clientId: X,
      schemaIds: ['a'],
      modeIds: [],
      goals: 'enc-goals',
      earlyExperience: null,
      unmetNeeds: null,
      triggers: null,
      copingStyles: null,
      currentProblems: null,
      modeLinks: [],
      schemaLinks: [],
    };
    const update = jest.fn();
    const tx = {
      clientConceptualization: {
        findMany: jest
          .fn()
          .mockResolvedValueOnce([srcRow])
          .mockResolvedValueOnce([]),
        findFirst: jest
          .fn()
          .mockResolvedValue({ id: 20, history: [{ savedAt: 'old' }] }),
        update,
      },
    };
    expect(await foldConceptConflicts(tx as never, S, T)).toBe(1);
    const hist = update.mock.calls[0][0].data.history;
    expect(hist).toHaveLength(2);
    expect(hist[0]).toMatchObject({ goals: 'enc-goals', schemaIds: ['a'] });
    expect(hist[1]).toEqual({ savedAt: 'old' });
  });

  // assertWritable здесь не нужен: слияние не расшифровывает и не пишет поля
  // заново — шифротекст (и нечитаемый) переезжает байт в байт.
  it('нечитаемый шифротекст source и снимки target переезжают как есть', async () => {
    const BAD = 'v1:deadbeef:not-decryptable';
    const srcRow = {
      id: 10,
      therapistId: S,
      clientId: X,
      schemaIds: BAD,
      modeIds: BAD,
      concernIds: BAD,
      goals: BAD,
      earlyExperience: BAD,
      unmetNeeds: BAD,
      triggers: BAD,
      copingStyles: BAD,
      currentProblems: BAD,
      modeTransitions: BAD,
      modeLinks: BAD,
      schemaLinks: BAD,
    };
    const oldHist = [BAD, { savedAt: 'old', goals: BAD }];
    const update = jest.fn();
    const tx = {
      clientConceptualization: {
        findMany: jest
          .fn()
          .mockResolvedValueOnce([srcRow])
          .mockResolvedValueOnce([]),
        findFirst: jest.fn().mockResolvedValue({ id: 20, history: oldHist }),
        update,
      },
    };
    await foldConceptConflicts(tx as never, S, T);
    const { where, data } = update.mock.calls[0][0];
    expect(where).toEqual({ id: 20 });
    expect(Object.keys(data)).toEqual(['history']);
    const { savedAt, ...fields } = data.history[0];
    expect(typeof savedAt).toBe('string');
    expect(Object.values(fields).every((v) => v === BAD)).toBe(true);
    expect(data.history.slice(1)).toEqual(oldHist);
  });

  it('колесо и карта source: пустые у target — в target, занятые — в снимок', async () => {
    const run = async (mine: Record<string, unknown>) => {
      const update = jest.fn();
      const src = {
        id: 10,
        therapistId: S,
        clientId: X,
        needLinks: 'enc-w',
        modeMapNodes: ['n'],
        modeMapEdges: [],
      };
      const tx = {
        clientConceptualization: {
          findMany: jest
            .fn()
            .mockResolvedValueOnce([src])
            .mockResolvedValueOnce([]),
          findFirst: jest
            .fn()
            .mockResolvedValue({ id: 20, history: [], ...mine }),
          update,
        },
      };
      await foldConceptConflicts(tx as never, S, T);
      return update.mock.calls[0][0].data;
    };
    const empty = await run({
      needLinks: [],
      modeMapNodes: [],
      modeMapEdges: [],
    });
    expect(empty).toMatchObject({
      needLinks: 'enc-w',
      modeMapNodes: ['n'],
      modeMapEdges: [],
    });
    expect(empty.history[0].needLinks).toBeUndefined();

    const busy = await run({
      needLinks: 'enc-t',
      modeMapNodes: [],
      modeMapEdges: ['e'],
    });
    expect(busy.needLinks).toBeUndefined();
    expect(busy.modeMapNodes).toBeUndefined();
    expect(busy.history[0]).toMatchObject({
      needLinks: 'enc-w',
      modeMapNodes: ['n'],
      modeMapEdges: [],
    });
  });

  it('конфликта нет — строка не трогается', async () => {
    const update = jest.fn();
    const tx = {
      clientConceptualization: {
        findMany: jest.fn().mockResolvedValue([{ id: 1, clientId: X }]),
        findFirst: jest.fn().mockResolvedValue(null),
        update,
      },
    };
    expect(await foldConceptConflicts(tx as never, S, T)).toBe(0);
    expect(update.mock.calls).toEqual([]);
  });
});
