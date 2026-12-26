// Перенос подписки при слиянии аккаунтов. Регрессия найдена аудитом
// 2026-09: Subscription привязана к telegramId, а merge переносит строки
// запросом `WHERE "userId" = source` — подписка оставалась на удаляемом
// аккаунте, списания продолжались, а объединённый аккаунт её не видел и не
// мог отменить. Денежный путь, поэтому проверяем итоговое ЗНАЧЕНИЕ, а не
// «update вызван».
import {
  reassignSubscriptions,
  conflictAlertText,
} from './merge-subscriptions';
import { MergeService } from './merge.service';

const SRC = 111n;
const TGT = 222n;

/**
 * Поддельная транзакция поверх массива строк: $queryRaw считает живые/всего
 * по telegramId, $executeRaw реально перевешивает — так тест видит итоговое
 * состояние таблицы, а не факт вызова.
 */
function makeTx(
  rows: Array<{ telegramId: bigint | null; status: string; userId?: bigint }>,
) {
  const calls: string[] = [];
  const LIVE = ['pending', 'active', 'past_due'];
  return {
    rows,
    calls,
    $queryRaw: jest.fn((sql: { values?: unknown[] }) => {
      // Последнее значение в шаблоне — telegramId, по которому считаем.
      const values = sql.values ?? [];
      const tg = values[values.length - 1] as bigint;
      const mine = rows.filter((r) => r.telegramId === tg || r.userId === tg);
      return Promise.resolve([
        {
          live: BigInt(mine.filter((r) => LIVE.includes(r.status)).length),
          total: BigInt(mine.length),
        },
      ]);
    }),
    therapyRelation: { count: jest.fn().mockResolvedValue(0) },
    $executeRaw: jest.fn((sql: { values?: unknown[] }) => {
      calls.push('update');
      // Порядок значений в SQL: [src, tgt (telegramId), tgt (userId), src, src].
      const vals = (sql.values ?? []) as bigint[];
      if (vals.length !== 5) return Promise.resolve(0); // чужой UPDATE merge
      const [oldId, newId] = vals;
      for (const r of rows) {
        if (r.telegramId !== oldId && r.userId !== oldId) continue;
        if (r.telegramId === oldId) r.telegramId = newId;
        r.userId = newId;
      }
      return Promise.resolve(rows.length);
    }),
  };
}

describe('reassignSubscriptions — подписка переезжает за пользователем', () => {
  it('подписка источника перевешивается на целевой аккаунт', async () => {
    const tx = makeTx([{ telegramId: SRC, status: 'active' }]);
    const out = await reassignSubscriptions(tx as never, SRC, TGT);

    expect(out).toEqual({ kind: 'moved', count: 1 });
    // Read-after-write: строка реально лежит под новым номером — именно так
    // её потом ищут показ и отмена подписки.
    expect(tx.rows).toEqual([
      { telegramId: TGT, userId: TGT, status: 'active' },
    ]);
  });

  it('отменённая подписка тоже переезжает — история остаётся у человека', async () => {
    const tx = makeTx([{ telegramId: SRC, status: 'cancelled' }]);
    const out = await reassignSubscriptions(tx as never, SRC, TGT);

    expect(out).toEqual({ kind: 'moved', count: 1 });
    expect(tx.rows[0].telegramId).toBe(TGT);
  });

  it('живые подписки с обеих сторон — НЕ переносим, зовём человека', async () => {
    const tx = makeTx([
      { telegramId: SRC, status: 'active' },
      { telegramId: TGT, status: 'active' },
    ]);
    const out = await reassignSubscriptions(tx as never, SRC, TGT);

    expect(out).toEqual({ kind: 'conflict', sourceLive: 1, targetLive: 1 });
    // Ничего не тронуто: два активных списания на одном аккаунте — хуже,
    // чем неперенесённая подписка.
    expect(tx.calls).toEqual([]);
    expect(tx.rows[0].telegramId).toBe(SRC);
  });

  it('у цели только отменённая — перенос идёт (двойного списания не будет)', async () => {
    const tx = makeTx([
      { telegramId: SRC, status: 'active' },
      { telegramId: TGT, status: 'cancelled' },
    ]);
    const out = await reassignSubscriptions(tx as never, SRC, TGT);

    expect(out).toEqual({ kind: 'moved', count: 1 });
    expect(tx.rows.every((r) => r.telegramId === TGT)).toBe(true);
  });

  it('подписок у источника нет — merge проходит без лишних запросов', async () => {
    const tx = makeTx([]);
    const out = await reassignSubscriptions(tx as never, SRC, TGT);

    expect(out).toEqual({ kind: 'none' });
    expect(tx.calls).toEqual([]);
    // Цель не опрашивается вовсе — считать нечего.
    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
  });
});

describe('conflictAlertText — админ получает разбираемый текст', () => {
  it('называет оба номера и обе цифры', () => {
    const text = conflictAlertText(SRC, TGT, {
      kind: 'conflict',
      sourceLive: 1,
      targetLive: 2,
    });

    expect(text).toContain('111');
    expect(text).toContain('222');
    expect(text).toContain('двойное списание');
  });
});

// Ветка алерта в самом MergeService: конфликт обязан уйти в
// SecurityLogService (там бюджет DM), а не прямым notifyAdminWithFallback —
// правило №14, это же проверяет гейт check-alert-throttle.
describe('MergeService — конфликт подписок сообщается через бюджетированный канал', () => {
  it('зовёт securityLog.log с событием merge_subscription_conflict и обоими номерами', async () => {
    const rows = [
      { telegramId: SRC, status: 'active' },
      { telegramId: TGT, status: 'active' },
    ];
    const tx = makeTx(rows);
    const prisma = {
      $transaction: async (cb: (t: unknown) => Promise<void>) => {
        await cb({
          ...tx,
          user: { findUnique: jest.fn().mockResolvedValue(null) },
          // merge-combine.ts ищет пары по объединяемым таблицам (R3) — пар нет.
          therapistRequest: {
            findUnique: jest.fn().mockResolvedValue(null),
            delete: jest.fn(),
          },
          fullConcept: { findMany: jest.fn().mockResolvedValue([]) },
          clientConceptualization: {
            findMany: jest.fn().mockResolvedValue([]),
          },
          therapyPath: { findMany: jest.fn().mockResolvedValue([]) },
          note: { findMany: jest.fn().mockResolvedValue([]) },
          gratitudeDiaryEntry: { findMany: jest.fn().mockResolvedValue([]) },
          userSafePlace: { findMany: jest.fn().mockResolvedValue([]) },
          ysqResult: { findMany: jest.fn().mockResolvedValue([]) },
          userSchemaNote: { findMany: jest.fn().mockResolvedValue([]) },
          userModeNote: { findMany: jest.fn().mockResolvedValue([]) },
          $executeRaw: jest.fn().mockResolvedValue(0),
        });
      },
    };
    const securityLog = { log: jest.fn() };
    const svc = new MergeService(prisma as never, securityLog as never);

    await svc.merge(SRC, TGT);

    expect(securityLog.log).toHaveBeenCalledWith(
      'merge_subscription_conflict',
      expect.objectContaining({
        sourceId: '111',
        targetId: '222',
        sourceLive: 1,
        targetLive: 1,
      }),
    );
  });

  it('без конфликта сигнализация молчит', async () => {
    const tx = makeTx([{ telegramId: SRC, status: 'active' }]);
    const prisma = {
      $transaction: async (cb: (t: unknown) => Promise<void>) => {
        await cb({
          ...tx,
          user: { findUnique: jest.fn().mockResolvedValue(null) },
          // merge-combine.ts ищет пары по объединяемым таблицам (R3) — пар нет.
          therapistRequest: {
            findUnique: jest.fn().mockResolvedValue(null),
            delete: jest.fn(),
          },
          fullConcept: { findMany: jest.fn().mockResolvedValue([]) },
          clientConceptualization: {
            findMany: jest.fn().mockResolvedValue([]),
          },
          therapyPath: { findMany: jest.fn().mockResolvedValue([]) },
          note: { findMany: jest.fn().mockResolvedValue([]) },
          gratitudeDiaryEntry: { findMany: jest.fn().mockResolvedValue([]) },
          userSafePlace: { findMany: jest.fn().mockResolvedValue([]) },
          ysqResult: { findMany: jest.fn().mockResolvedValue([]) },
          userSchemaNote: { findMany: jest.fn().mockResolvedValue([]) },
          userModeNote: { findMany: jest.fn().mockResolvedValue([]) },
        });
      },
    };
    const securityLog = { log: jest.fn() };

    await new MergeService(prisma as never, securityLog as never).merge(
      SRC,
      TGT,
    );

    expect(securityLog.log).not.toHaveBeenCalled();
    // И подписка при этом реально переехала — молчание не от того, что
    // перенос вообще не выполнялся.
    expect(rowsOf(tx)).toEqual([
      { telegramId: TGT, userId: TGT, status: 'active' },
    ]);
  });
});

function rowsOf(tx: ReturnType<typeof makeTx>) {
  return tx.rows;
}

// Ночной мутационный замер (stryker.golden-auth.config.json): конфликт —
// только когда живые подписки с ОБЕИХ сторон; заголовок алерта.
describe('reassignSubscriptions — граница конфликта под мутационным замером', () => {
  it('у источника только отменённая, у цели живая — перенос, не конфликт', async () => {
    const tx = makeTx([
      { telegramId: SRC, status: 'cancelled' },
      { telegramId: TGT, status: 'active' },
    ]);
    expect(await reassignSubscriptions(tx as never, SRC, TGT)).toEqual({
      kind: 'moved',
      count: 1,
    });
    expect(tx.rows.every((r) => r.telegramId === TGT)).toBe(true);
  });

  it('алерт начинается с заголовка: подписка НЕ перенесена', () => {
    const text = conflictAlertText(SRC, TGT, {
      kind: 'conflict',
      sourceLive: 1,
      targetLive: 1,
    });
    expect(
      text.startsWith('⚠️ Слияние аккаунтов: подписка НЕ перенесена\n\n'),
    ).toBe(true);
  });
});

describe('reassignSubscriptions — подписка с сайта (userId, без telegramId)', () => {
  it('оформил на сайте → слияние: подписка у итогового аккаунта', async () => {
    const tx = makeTx([{ telegramId: null, userId: SRC, status: 'active' }]);
    const out = await reassignSubscriptions(tx as never, SRC, TGT);
    expect(out).toEqual({ kind: 'moved', count: 1 });
    expect(tx.rows).toEqual([
      { telegramId: null, userId: TGT, status: 'active' },
    ]);
  });

  it('живые с обеих сторон (сайт + Telegram) — конфликт, дубля нет', async () => {
    const tx = makeTx([
      { telegramId: null, userId: SRC, status: 'active' },
      { telegramId: TGT, status: 'active' },
    ]);
    const out = await reassignSubscriptions(tx as never, SRC, TGT);
    expect(out.kind).toBe('conflict');
    expect(tx.rows[0].userId).toBe(SRC);
  });
});

describe('reassignSubscriptions — telegramId и userId разные', () => {
  it('подписка с telegramId=SRC и userId=другой: оба указателя на целевой', async () => {
    const tx = makeTx([{ telegramId: SRC, userId: 999n, status: 'active' }]);
    await reassignSubscriptions(tx as never, SRC, TGT);
    expect(tx.rows).toEqual([
      { telegramId: TGT, userId: TGT, status: 'active' },
    ]);
  });
});
