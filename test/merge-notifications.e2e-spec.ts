// Слияние и очередь уведомлений на живом Postgres: у двух аккаунтов не должно
// остаться двух одинаковых ждущих. Только при E2E_REAL_DB=1 (джоба `migrations`).
import { INestApplication } from '@nestjs/common';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';
import { MergeService } from '../src/auth/merge.service';

const REAL_DB = process.env.E2E_REAL_DB === '1';
const describeOnRealDb = REAL_DB ? describe : describe.skip;

describeOnRealDb('e2e: merge — дубли очереди уведомлений', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];
  const SRC = 770_000_941n;
  const TGT = 1_000_000_000_000_941n;
  const AT = new Date('2030-03-01T18:00:00Z');
  const NEXT = new Date('2030-03-02T18:00:00Z');

  beforeAll(async () => {
    const built = await buildTestApp();
    app = built.app;
    prisma = built.prisma;
  });
  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, [SRC, TGT]);
    await app.close();
  });
  beforeEach(async () => {
    await cleanupOwnershipFixtures(prisma, [SRC, TGT]);
    await prisma.user.create({ data: { id: SRC } });
    await prisma.user.create({ data: { id: TGT } });
  });

  const add = (userId: bigint, type: string, sendAt = AT, sent = false) =>
    prisma.scheduledNotification.create({
      data: { userId, type, sendAt, sentAt: sent ? sendAt : null },
    });
  const pendingAfterMerge = async () => {
    await app.get(MergeService).merge(SRC, TGT);
    const rows = await prisma.scheduledNotification.findMany({
      where: { userId: TGT, sentAt: null, cancelledAt: null },
      orderBy: [{ type: 'asc' }, { sendAt: 'asc' }],
    });
    return rows.map((r) => [r.type, r.sendAt.toISOString()]);
  };

  it('одинаковое запланированное у обоих — остаётся одно', async () => {
    await add(SRC, 'reminder');
    await add(TGT, 'reminder');
    expect(await pendingAfterMerge()).toEqual([['reminder', AT.toISOString()]]);
  });

  it('пройденный в другом аккаунте шаг онбординга не повторяется (оба порядка)', async () => {
    await add(SRC, 'onboarding_3', AT, true);
    await add(TGT, 'onboarding_3');
    await add(TGT, 'onboarding_7', AT, true);
    await add(SRC, 'onboarding_7');
    expect(await pendingAfterMerge()).toEqual([]);
  });

  it('разные поводы и разные дни плана остаются', async () => {
    await add(SRC, 'task_assigned');
    await add(TGT, 'task_assigned');
    await add(SRC, 'practice_reminder', NEXT);
    await add(TGT, 'practice_reminder', AT);
    await add(SRC, 'summary');
    expect(await pendingAfterMerge()).toEqual([
      ['practice_reminder', AT.toISOString()],
      ['practice_reminder', NEXT.toISOString()],
      ['summary', AT.toISOString()],
      ['task_assigned', AT.toISOString()],
      ['task_assigned', AT.toISOString()],
    ]);
  });
});
