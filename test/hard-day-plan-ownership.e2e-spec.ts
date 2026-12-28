// e2e «План на трудный день»: ownership новой ручки и путь «сохранил → нашёл»,
// в том числе факт «план сохранён» в «Мой путь». Гоняется на фейке и на живом Postgres.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import {
  cleanupOwnershipFixtures,
  seedUsers,
} from './e2e-support/cleanup-fixtures';

describe('e2e smoke: ownership «План на трудный день»', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const secret = () => process.env.JWT_SECRET as string;
  const USER_A = 1_000_000_000_000_113n;
  const USER_B = 1_000_000_000_000_114n;
  const ALL = [USER_A, USER_B];

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, ALL);
    await seedUsers(prisma, ALL);
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL);
    await app.close();
  });

  const as = (user: bigint) => {
    const auth = `Bearer ${signAccessToken(user, secret())}`;
    const http = () => request(app.getHttpServer());
    return {
      get: (url: string) => http().get(url).set('Authorization', auth),
      delete: (url: string) => http().delete(url).set('Authorization', auth),
      post: (url: string, body: object) =>
        http().post(url).set('Authorization', auth).send(body),
    };
  };
  const planOf = async (user: bigint) =>
    (await as(user).get('/api/hard-day-plan')).body as {
      phrase?: string;
      actions?: string[];
    };
  const saved = async (user: bigint) =>
    (await as(user).get('/api/journey')).body.counts.hardDayPlan;

  it('A видит и правит свой план, B — нет и стереть чужой не может', async () => {
    const first = await as(USER_A).post('/api/hard-day-plan', {
      phrase: 'Сейчас одиноко. Это можно чувствовать.',
      actions: ['write_close'],
    });
    expect(first.status).toBeLessThan(300);
    await as(USER_A).post('/api/hard-day-plan', {
      phrase: 'Можно не спешить.',
      actions: ['walk', 'breathe'],
    });
    expect(await planOf(USER_A)).toMatchObject({
      phrase: 'Можно не спешить.',
      actions: ['walk', 'breathe'],
    });
    expect((await planOf(USER_B)).phrase).toBeUndefined();
    expect(await saved(USER_A)).toBe(true);
    expect(await saved(USER_B)).toBe(false);

    await as(USER_B).delete('/api/hard-day-plan');
    expect((await planOf(USER_A)).phrase).toBe('Можно не спешить.');

    await as(USER_A).delete('/api/hard-day-plan');
    expect((await planOf(USER_A)).phrase).toBeUndefined();
    expect(await saved(USER_A)).toBe(false);
  });

  it('пустая фраза и чужое действие не сохраняются; без входа — 401', async () => {
    for (const body of [
      { phrase: '   ', actions: [] },
      { phrase: 'ок', actions: ['sleep'] },
    ])
      expect((await as(USER_A).post('/api/hard-day-plan', body)).status).toBe(
        400,
      );
    const anon = await request(app.getHttpServer()).get('/api/hard-day-plan');
    expect(anon.status).toBe(401);
  });
});
