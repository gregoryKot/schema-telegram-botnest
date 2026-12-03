// e2e SMOKE: DELETE /api/rating (правило №31) — оценка дня убирается строкой
// целиком и только своя. Ключ (userId, needId, date) берётся из подписи, так
// что чужой DELETE того же дня трогает лишь свою (пустую) строку.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import {
  cleanupOwnershipFixtures,
  seedUsers,
} from './e2e-support/cleanup-fixtures';

describe('e2e smoke: удаление оценки дня (ownership)', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const secret = () => process.env.JWT_SECRET as string;
  const USER_A = 1_000_000_000_000_121n;
  const USER_B = 1_000_000_000_000_122n;
  const ALL = [USER_A, USER_B];
  const DAY = '2026-07-17';
  const KEY = { needId: 'play', date: DAY };

  const server = () => app.getHttpServer();
  const auth = (id: bigint) => `Bearer ${signAccessToken(id, secret())}`;
  const ratingsOf = (id: bigint) =>
    request(server())
      .get(`/api/ratings?date=${DAY}`)
      .set('Authorization', auth(id));

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, ALL);
    await seedUsers(prisma, ALL);
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL);
    await app.close();
  });

  it('B не убирает оценку A, а A убирает свою', async () => {
    const saved = await request(server())
      .post('/api/rating')
      .set('Authorization', auth(USER_A))
      .send({ ...KEY, value: 6 });
    expect(saved.status).toBeLessThan(300);

    const stranger = await request(server())
      .delete('/api/rating')
      .set('Authorization', auth(USER_B))
      .send(KEY);
    expect(stranger.status).toBe(200);
    expect((await ratingsOf(USER_A)).body).toEqual({ play: 6 });

    const own = await request(server())
      .delete('/api/rating')
      .set('Authorization', auth(USER_A))
      .send(KEY);
    expect(own.status).toBe(200);
    expect((await ratingsOf(USER_A)).body).toEqual({});

    // Повтор из офлайн-очереди — не ошибка.
    const again = await request(server())
      .delete('/api/rating')
      .set('Authorization', auth(USER_A))
      .send(KEY);
    expect(again.status).toBe(200);
  });

  it('несуществующий день и чужой needId → 400', async () => {
    for (const body of [
      { needId: 'play', date: '2026-02-30' },
      { needId: 'nope', date: DAY },
    ]) {
      const res = await request(server())
        .delete('/api/rating')
        .set('Authorization', auth(USER_A))
        .send(body);
      expect(res.status).toBe(400);
    }
  });
});
