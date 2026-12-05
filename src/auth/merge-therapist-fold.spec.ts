import {
  foldConceptConflicts,
  foldPathConflicts,
  reconcileTherapistRequests,
} from './merge-therapist-fold';

const S = 1n;
const T = 2n;
const X = 3n;

describe('reconcileTherapistRequests (Т6б)', () => {
  const run = async (src: string | null, tgt: string | null) => {
    const rows: Record<string, { status: string } | null> = {
      '1': src ? { status: src } : null,
      '2': tgt ? { status: tgt } : null,
    };
    const del = jest.fn();
    const tx = {
      therapistRequest: {
        findUnique: jest.fn(({ where }) => rows[String(where.userId)]),
        delete: del,
      },
    };
    await reconcileTherapistRequests(tx as never, S, T);
    return del;
  };

  it('одобренная у source побеждает pending у target: заявка target закрыта', async () => {
    expect((await run('approved', 'pending')).mock.calls).toEqual([
      [{ where: { userId: T } }],
    ]);
  });
  it('pending у source не вытесняет одобренную у target', async () => {
    expect((await run('pending', 'approved')).mock.calls).toEqual([]);
  });
  it('нет одной из заявок — ничего не трогаем', async () => {
    expect((await run('approved', null)).mock.calls).toEqual([]);
  });
});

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

describe('foldPathConflicts (Т6в)', () => {
  it('этапы пути source дописываются в конец пути target', async () => {
    const updateMany = jest.fn();
    const tx = {
      therapyPath: {
        findMany: jest
          .fn()
          .mockResolvedValueOnce([{ id: 5, therapistId: S, clientId: X }])
          .mockResolvedValueOnce([]),
        findFirst: jest.fn().mockResolvedValue({ id: 6 }),
      },
      therapyPathPhase: {
        aggregate: jest.fn().mockResolvedValue({ _max: { position: 2 } }),
        updateMany,
      },
    };
    expect(await foldPathConflicts(tx as never, S, T)).toBe(1);
    expect(updateMany).toHaveBeenCalledWith({
      where: { pathId: 5 },
      data: { pathId: 6, position: { increment: 3 } },
    });
  });
});
