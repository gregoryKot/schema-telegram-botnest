// e2e SMOKE: мелкие ручки аккаунта (флаги, профиль, согласие, фраза) и
// hard-delete DELETE /api/user — удаляется только своё, чужое цело.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import {
  cleanupOwnershipFixtures,
  seedUsers,
} from './e2e-support/cleanup-fixtures';
import { encrypt } from '../src/utils/crypto';
import { newTotpSecret } from '../src/auth/totp-code';

describe('e2e smoke: account routes', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const USER_A = 7_100_000_000_000_001n;
  const USER_B = 7_100_000_000_000_002n;
  const USER_2FA = 7_100_000_000_000_003n;
  const ALL = [USER_A, USER_B, USER_2FA];

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, ALL);
    await seedUsers(prisma, ALL);
    // Фейк не знает пула фраз (сервис берёт встроенный) и VACUUM после удаления.
    if (process.env.E2E_REAL_DB !== '1')
      Object.assign(prisma, {
        healthyAdultPhrase: { findMany: () => Promise.resolve([]) },
        $executeRawUnsafe: () => Promise.resolve(0),
      });
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL);
    await app.close();
  });

  const anon = () => request(app.getHttpServer());
  function agentAs(userId: bigint) {
    const token = signAccessToken(userId, process.env.JWT_SECRET as string);
    const auth = (r: request.Test) => r.set('Authorization', `Bearer ${token}`);
    return {
      get: (url: string) => auth(anon().get(url)),
      post: (url: string, body: object = {}) =>
        auth(anon().post(url)).send(body),
      delete: (url: string) => auth(anon().delete(url)),
    };
  }
  const a = agentAs(USER_A);
  const b = agentAs(USER_B);

  it('без подписи — 401 на каждом маршруте', async () => {
    const results = [
      await anon().get('/api/user-flags'),
      await anon().get('/api/profile'),
      await anon().post('/api/profile/name').send({ name: 'x' }),
      await anon().get('/api/disclaimer'),
      await anon().post('/api/disclaimer').send({}),
      await anon().get('/api/healthy-phrase'),
      await anon().delete('/api/user'),
    ];
    expect(results.map((r) => r.status)).toEqual(Array(7).fill(401));
  });

  it('user-flags: свои флаги, чужие не подмешиваются', async () => {
    await prisma.user.update({
      where: { id: USER_A },
      data: { therapistMode: true, onboardingV2Done: true },
    });
    const mine = await a.get('/api/user-flags');
    expect(mine.status).toBe(200);
    expect(mine.body.therapistMode).toBe(true);
    expect(mine.body).toHaveProperty('onboardingV2Done');
    const other = await b.get('/api/user-flags');
    expect(other.body.therapistMode).not.toBe(true);
  });

  it('profile/name → profile: имя меняется только у себя', async () => {
    const saved = await a.post('/api/profile/name', { name: '  Аня  ' });
    expect(saved.status).toBe(201);
    expect(saved.body).toEqual({ ok: true });
    const mine = await a.get('/api/profile');
    expect(mine.status).toBe(200);
    expect(mine.body).toMatchObject({ name: 'Аня', role: 'CLIENT' });
    expect(mine.body.mySchemaIds).toEqual([]);
    expect((await b.get('/api/profile')).body.name).not.toBe('Аня');
    expect((await a.post('/api/profile/name', { name: ' ' })).status).toBe(400);
  });

  it('disclaimer: согласие записывается только себе', async () => {
    const saved = await a.post('/api/disclaimer', { version: 'e2e-v1' });
    expect(saved.status).toBe(201);
    const mine = await a.get('/api/disclaimer');
    expect(mine.body).toEqual({ accepted: true, version: 'e2e-v1' });
    const other = await b.get('/api/disclaimer');
    expect(other.status).toBe(200);
    expect(other.body).toEqual({ accepted: false, version: null });
  });

  it('healthy-phrase: непустая фраза из пула', async () => {
    const res = await a.get('/api/healthy-phrase');
    expect(res.status).toBe(200);
    expect(res.body.text).toEqual(expect.any(String));
    expect(res.body.text.length).toBeGreaterThan(0);
  });

  it('DELETE /api/user: при 2FA без кода — 403, данные целы', async () => {
    await prisma.user.update({
      where: { id: USER_2FA },
      data: {
        totpSecret: encrypt(newTotpSecret()),
        totpEnabledAt: new Date(),
      },
    });
    const res = await agentAs(USER_2FA).delete('/api/user');
    expect(res.status).toBe(403);
    expect(res.body.reason).toBe('totp_required');
    expect(
      await prisma.user.findUnique({ where: { id: USER_2FA } }),
    ).not.toBeNull();
  });

  it('DELETE /api/user: сносит только своё, чужие строки на месте', async () => {
    const date = '2099-04-04';
    for (const who of [a, b]) {
      await who.post('/api/rating', { needId: 'attachment', value: 6 });
      await who.post('/api/note', { date, text: 'заметка', tags: [] });
    }
    const count = async (userId: bigint) => ({
      ratings: (await prisma.rating.findMany({ where: { userId } })).length,
      notes: (await prisma.note.findMany({ where: { userId } })).length,
    });
    expect(await count(USER_A)).toEqual({ ratings: 1, notes: 1 });

    const res = await a.delete('/api/user');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });

    expect(await count(USER_A)).toEqual({ ratings: 0, notes: 0 });
    expect(await prisma.user.findUnique({ where: { id: USER_A } })).toBeNull();
    expect((await a.get('/api/profile')).status).toBe(401);
    expect(await count(USER_B)).toEqual({ ratings: 1, notes: 1 });
    expect((await b.get(`/api/note?date=${date}`)).body.text).toBe('заметка');
  });
});
