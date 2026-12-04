// docs/open/therapy.md «Гонка двух параллельных запросов не закрыта атомарно»:
// два одновременных «Запросить тест» одного терапевта оба видели «открытого
// задания нет» и создавали по строке `UserTask`. Фейк ниже — Read Committed:
// транзакция пишет в свою копию и коммитит в конце; после advisory-лока
// следующий запрос видит закоммиченное (как Postgres). Без лока обе копии
// пусты — два задания. Живой Postgres — test/notify-from-other.e2e-spec.ts.
import {
  createFakeTable,
  type Row,
} from '../test-support/fake-prisma.spec-helper';
import { requestYsq, YSQ_TASK_TYPE } from './ysq-request';

const T = 10n;
const C = 20n;

function makeLockingDeps() {
  const tasks: Row[] = [];
  const held = new Map<string, Promise<void>>();
  const lockKeys: string[] = [];
  const prisma = {
    userTask: createFakeTable(tasks, { defaults: { done: null } }),
    user: { findUnique: jest.fn(() => Promise.resolve({ firstName: 'Анна' })) },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => {
      let work: Row[] = tasks.map((r) => ({ ...r }));
      let seen = work.length;
      let release: () => void = () => undefined;
      const tx = {
        get userTask() {
          return createFakeTable(work, { defaults: { done: null } });
        },
        $executeRaw: async (sql: { values: unknown[] }) => {
          const key = String(sql.values[0]);
          lockKeys.push(key);
          while (held.has(key)) await held.get(key);
          held.set(key, new Promise<void>((r) => (release = r)));
          const freed = release;
          release = () => {
            held.delete(key);
            freed();
          };
          work = tasks.map((r) => ({ ...r })); // следующий оператор видит коммит
          seen = work.length;
          return 0;
        },
      };
      try {
        const result = await fn(tx);
        tasks.push(...work.slice(seen)); // коммит: вставки этой транзакции
        return result;
      } finally {
        release();
      }
    },
  };
  const notifications = {
    hasPending: jest.fn(() => Promise.resolve(false)),
    schedule: jest.fn(() => Promise.resolve()),
  };
  const relations = { assertHasClient: jest.fn(() => Promise.resolve()) };
  const deps = { prisma, notifications, relations } as never;
  return { deps, tasks, notifications, lockKeys };
}

const ysq = (rows: Row[]) => rows.filter((r) => r.type === YSQ_TASK_TYPE);

describe('requestYsq — гонка двух параллельных запросов', () => {
  it('два одновременных запроса одного терапевта: оба успешны, одно задание, одно сообщение', async () => {
    const { deps, tasks, notifications } = makeLockingDeps();
    await expect(
      Promise.all([requestYsq(deps, T, C), requestYsq(deps, T, C)]),
    ).resolves.toEqual([undefined, undefined]);
    expect(ysq(tasks)).toHaveLength(1);
    expect(ysq(tasks)[0]).toMatchObject({ userId: C, assignedBy: T });
    expect(notifications.schedule).toHaveBeenCalledTimes(1);
  });

  it('лок — на пару «терапевт → клиент»: другой клиент не ждёт чужой транзакции', async () => {
    const { deps, tasks, lockKeys } = makeLockingDeps();
    await Promise.all([requestYsq(deps, T, C), requestYsq(deps, T, C + 1n)]);
    expect(ysq(tasks)).toHaveLength(2);
    expect(new Set(lockKeys)).toEqual(
      new Set([`ysq-request:${T}:${C}`, `ysq-request:${T}:${C + 1n}`]),
    );
  });
});
