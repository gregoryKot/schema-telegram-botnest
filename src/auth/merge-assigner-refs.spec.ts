// D-6 аудита 2026-10: UserTask.assignedBy и LoginTicket.approvedUserId не
// переносились при слиянии. Проверяем и сам хелпер (SQL + значения), и то, что
// merge() его реально вызывает — внутри транзакции и до удаления source.
import { remapAssignerRefs } from './merge-assigner-refs';
import { MergeService } from './merge.service';

type Call = { sql: string; values: unknown[] };
const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

function fakeTx() {
  const calls: Call[] = [];
  const tx = {
    therapyRelation: { count: jest.fn().mockResolvedValue(0) },
    $executeRaw: jest.fn((q: { sql: string; values: unknown[] }) => {
      calls.push({ sql: norm(q.sql), values: q.values });
      return Promise.resolve(0);
    }),
  };
  return { tx, calls };
}

describe('remapAssignerRefs', () => {
  it('переписывает assignedBy и approvedUserId с source на target (и только их)', async () => {
    const { tx, calls } = fakeTx();
    await remapAssignerRefs(tx as never, 111n, 222n);
    expect(calls).toEqual([
      {
        sql: 'UPDATE "UserTask" SET "assignedBy" = CASE WHEN "userId" = ? THEN NULL ELSE ?::bigint END WHERE "assignedBy" = ?',
        values: [222n, 222n, 111n],
      },
      {
        sql: 'UPDATE "LoginTicket" SET "approvedUserId" = ? WHERE "approvedUserId" = ?',
        values: [222n, 111n],
      },
    ]);
  });
});

describe('MergeService.merge вызывает remapAssignerRefs', () => {
  it('UPDATE assignedBy/approvedUserId идут в транзакции ДО удаления User source', async () => {
    const { tx, calls } = fakeTx();
    const prisma = {
      $transaction: (fn: (t: unknown) => Promise<void>) => fn(tx),
      // recoveryEmail/флаги и подписки читают то, что мерж-хелперы просят у tx:
    };
    const withReads = {
      ...tx,
      $queryRaw: jest.fn().mockResolvedValue([]),
      user: {
        findUnique: jest.fn().mockResolvedValue(null),
        update: jest.fn(),
      },
      subscription: {
        findMany: jest.fn().mockResolvedValue([]),
        updateMany: jest.fn(),
      },
      // merge-combine.ts ищет пары по объединяемым таблицам (R3) — пар нет.
      therapistRequest: {
        findUnique: jest.fn().mockResolvedValue(null),
        delete: jest.fn(),
      },
      fullConcept: { findMany: jest.fn().mockResolvedValue([]) },
      clientConceptualization: { findMany: jest.fn().mockResolvedValue([]) },
      therapyPath: { findMany: jest.fn().mockResolvedValue([]) },
      note: { findMany: jest.fn().mockResolvedValue([]) },
      gratitudeDiaryEntry: { findMany: jest.fn().mockResolvedValue([]) },
      userSafePlace: { findMany: jest.fn().mockResolvedValue([]) },
      ysqResult: { findMany: jest.fn().mockResolvedValue([]) },
      userSchemaNote: { findMany: jest.fn().mockResolvedValue([]) },
      userModeNote: { findMany: jest.fn().mockResolvedValue([]) },
    };
    prisma.$transaction = (fn) => fn(withReads);
    const svc = new MergeService(prisma as never, { log: jest.fn() } as never);
    await svc.merge(111n, 222n).catch(() => undefined);

    const idx = (needle: string) =>
      calls.findIndex((c) => c.sql.includes(needle));
    expect(idx('UPDATE "UserTask" SET "assignedBy"')).toBeGreaterThanOrEqual(0);
    expect(
      idx('UPDATE "LoginTicket" SET "approvedUserId"'),
    ).toBeGreaterThanOrEqual(0);
    expect(idx('UPDATE "UserTask" SET "assignedBy"')).toBeLessThan(
      idx('DELETE FROM "User"'),
    );
  });
});
