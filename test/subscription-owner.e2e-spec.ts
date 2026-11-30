// Аудит 2026-11-29, В4: подписка, оформленная на сайте, не записывала
// владельца — удаление и слияние аккаунта её не находили, списания шли дальше.
// Проход через шов: настоящая ручка POST /api/subscription с сессией сайта →
// настоящие удаление и слияние → строка в базе (правило №4: место записи
// владельца и два места поиска обязаны совпадать).
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import {
  cleanupOwnershipFixtures,
  seedUsers,
} from './e2e-support/cleanup-fixtures';
import { AccountService } from '../src/bot/account.service';
import { MergeService } from '../src/auth/merge.service';

const REAL_DB = process.env.E2E_REAL_DB === '1';
const describeOnRealDb = REAL_DB ? describe : describe.skip;

const [A, S, T] = [1n, 2n, 3n].map((n) => 5_000_000_000_004_400n + n);
const ALL = [A, S, T];
jest.setTimeout(120_000);

// Слияние — сырой SQL, фейк Prisma его не исполняет: только живой Postgres.
describeOnRealDb('e2e: подписка с сайта привязана к аккаунту', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];
  const prevEnabled = process.env.SUBSCRIPTION_ENABLED;

  const wipeSubs = () =>
    prisma.subscription.deleteMany({ where: { telegramId: { in: ALL } } });

  beforeAll(async () => {
    process.env.SUBSCRIPTION_ENABLED = 'true';
    ({ app, prisma } = await buildTestApp());
  });
  afterAll(async () => {
    await wipeSubs();
    await cleanupOwnershipFixtures(prisma, ALL);
    await app.close();
    if (prevEnabled === undefined) delete process.env.SUBSCRIPTION_ENABLED;
    else process.env.SUBSCRIPTION_ENABLED = prevEnabled;
  });
  beforeEach(async () => {
    await wipeSubs();
    await cleanupOwnershipFixtures(prisma, ALL);
    await seedUsers(prisma, ALL);
  });

  async function subscribeAs(userId: bigint): Promise<string> {
    const token = signAccessToken(userId, process.env.JWT_SECRET as string);
    const res = await request(app.getHttpServer())
      .post('/api/subscription')
      .set('Authorization', `Bearer ${token}`)
      .send({ period: 'month', acceptedOffer: true });
    expect(res.status).toBe(200);
    return (res.body as { cancelToken: string }).cancelToken;
  }

  const byToken = (cancelToken: string) =>
    prisma.subscription.findUnique({ where: { cancelToken } });

  it('оформил с сайта → удалил аккаунт → подписки нет', async () => {
    const cancelToken = await subscribeAs(A);
    expect((await byToken(cancelToken))?.telegramId).toBe(A);

    await app.get(AccountService).deleteAllUserData(A);

    expect(await byToken(cancelToken)).toBeNull();
  });

  it('оформил с сайта → слил аккаунт → подписка у целевого и уходит с ним', async () => {
    const cancelToken = await subscribeAs(S);

    await app.get(MergeService).merge(S, T);
    expect((await byToken(cancelToken))?.telegramId).toBe(T);

    await app.get(AccountService).deleteAllUserData(T);
    expect(await byToken(cancelToken)).toBeNull();
  });

  it('аноним оформляет без владельца — ручка остаётся открытой', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/subscription')
      .send({ period: 'month', acceptedOffer: true });
    expect(res.status).toBe(200);
    const { cancelToken } = res.body as { cancelToken: string };
    expect((await byToken(cancelToken))?.telegramId).toBeNull();
    await prisma.subscription.delete({ where: { cancelToken } });
  });
});
