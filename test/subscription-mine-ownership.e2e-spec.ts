// e2e SMOKE «Моя подписка» (Б5 #1973): A видит и отменяет только свою подписку,
// чужая и гость — нет. Гоняется на фейковой Prisma и на живом Postgres.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import {
  cleanupOwnershipFixtures,
  cleanupPaymentFixtures,
  seedUsers,
} from './e2e-support/cleanup-fixtures';

describe('e2e smoke: ownership «Моя подписка»', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];
  const secret = () => process.env.JWT_SECRET as string;
  const USER_A = 1_000_000_000_000_111n;
  const USER_B = 1_000_000_000_000_112n;
  const ALL = [USER_A, USER_B];
  const TOKENS = ['e2e-mine-sub-a', 'e2e-mine-sub-b'];
  const fixture = {
    bookingCancelTokens: [],
    subscriptionCancelTokens: TOKENS,
    donationMarker: 'e2e-mine-sub',
  };

  const mk = (userId: bigint, cancelToken: string) =>
    prisma.subscription.create({
      data: {
        status: 'active',
        period: 'month',
        amount: 500,
        userId,
        cancelToken,
        nextChargeAt: new Date('2030-01-01T00:00:00Z'),
        acceptedOfferAt: new Date(),
      },
    });

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupPaymentFixtures(prisma, fixture);
    await cleanupOwnershipFixtures(prisma, ALL);
    await seedUsers(prisma, ALL);
    await mk(USER_A, TOKENS[0]);
    await mk(USER_B, TOKENS[1]);
  });

  afterAll(async () => {
    await cleanupPaymentFixtures(prisma, fixture);
    await cleanupOwnershipFixtures(prisma, ALL);
    await app.close();
  });

  it('гость не читает и не отменяет', async () => {
    const http = request(app.getHttpServer());
    expect((await http.get('/api/subscription/mine')).status).toBe(401);
    expect((await http.post('/api/subscription/cancel-mine')).status).toBe(401);
  });

  it('A отменяет свою, подписка B остаётся живой', async () => {
    const tokenA = signAccessToken(USER_A, secret());
    const tokenB = signAccessToken(USER_B, secret());
    const mine = await request(app.getHttpServer())
      .get('/api/subscription/mine')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(mine.status).toBe(200);
    expect(mine.body.subscription.status).toBe('active');
    expect(JSON.stringify(mine.body)).not.toContain(TOKENS[1]);

    const cancel = await request(app.getHttpServer())
      .post('/api/subscription/cancel-mine')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(cancel.status).toBe(200);

    const subA = await prisma.subscription.findFirst({
      where: { cancelToken: TOKENS[0] },
    });
    const subB = await prisma.subscription.findFirst({
      where: { cancelToken: TOKENS[1] },
    });
    expect(subA?.status).toBe('cancelled');
    expect(subA?.nextChargeAt).toBeNull();
    expect(subB?.status).toBe('active');

    const mineB = await request(app.getHttpServer())
      .get('/api/subscription/mine')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(mineB.body.subscription.status).toBe('active');
  });
});
