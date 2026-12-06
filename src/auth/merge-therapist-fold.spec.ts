import {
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
