// Слияние и AppActivity.source на живом Postgres: при общем дне сайт «сильнее»
// бота — день остаётся 'app', в каком бы аккаунте он ни был (оба порядка).
// Гоняется только при E2E_REAL_DB=1 (джоба `migrations`).
import { INestApplication } from '@nestjs/common';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';
import { MergeService } from '../src/auth/merge.service';

const REAL_DB = process.env.E2E_REAL_DB === '1';
const describeOnRealDb = REAL_DB ? describe : describe.skip;

describeOnRealDb('e2e: merge — AppActivity.source при общем дне', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];
  const SRC = 770_000_931n;
  const TGT = 1_000_000_000_000_931n;
  const DAY = '2026-03-01';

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

  it.each([
    ['bot', 'app', 'app'],
    ['app', 'bot', 'app'],
    ['bot', 'bot', 'bot'],
  ])(
    'source=%s, target=%s → у target день %s',
    async (srcSource, tgtSource, expected) => {
      await prisma.appActivity.create({
        data: { userId: SRC, date: DAY, source: srcSource },
      });
      await prisma.appActivity.create({
        data: { userId: TGT, date: DAY, source: tgtSource },
      });

      await app.get(MergeService).merge(SRC, TGT);

      const rows = await prisma.appActivity.findMany({
        where: { userId: { in: [SRC, TGT] } },
      });
      expect(rows.map((r) => [r.userId, r.date, r.source])).toEqual([
        [TGT, DAY, expected],
      ]);
    },
  );
});
