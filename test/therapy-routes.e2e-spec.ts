// e2e SMOKE: остальные therapy-ручки (custom-modes delete, rename-client,
// заявка, therapist-view, дневник и история клиента) — чужой терапевт и клиент
// не читают и не меняют данные.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import { codeFor } from './e2e-support/card-code';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';

describe('e2e smoke: therapy routes', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const T1 = 7_300_000_000_000_001n;
  const T2 = 7_300_000_000_000_002n;
  const C1 = 7_300_000_000_000_003n;
  const APPLICANT = 7_300_000_000_000_004n;
  const ALL = [T1, T2, C1, APPLICANT];
  let code: string;

  const dropRequests = () =>
    prisma.therapistRequest.deleteMany({ where: { userId: { in: ALL } } });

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
  const t1 = agentAs(T1);
  const t2 = agentAs(T2);
  const c1 = agentAs(C1);
  const applicant = agentAs(APPLICANT);

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await dropRequests();
    await cleanupOwnershipFixtures(prisma, ALL);
    for (const id of [T1, T2])
      await prisma.user.create({ data: { id, role: 'THERAPIST' } });
    for (const id of [C1, APPLICANT])
      await prisma.user.create({ data: { id, role: 'CLIENT' } });
    const invite = await t1.post('/api/therapy/invite');
    await c1.post('/api/therapy/join', { code: invite.body.code });
    code = await codeFor(prisma, T1, C1);
  });

  afterAll(async () => {
    await dropRequests();
    await cleanupOwnershipFixtures(prisma, ALL);
    await app.close();
  });

  it('без подписи — 401 на каждом маршруте', async () => {
    const results = [
      await anon().delete(`/api/therapy/custom-modes/${1}`),
      await anon().post(`/api/therapy/rename-client/${code}`),
      await anon().post('/api/therapy/become-therapist'),
      await anon().get('/api/therapy/request'),
      await anon().post('/api/therapy/therapist-view'),
      await anon().get(`/api/therapy/client/${code}/diary`),
      await anon().get(`/api/therapy/client-history/${code}`),
    ];
    expect(results.map((r) => r.status)).toEqual(Array(7).fill(401));
  });

  it('custom-modes: удаляет только владелец', async () => {
    const made = await t1.post('/api/therapy/custom-modes', { name: 'Мой' });
    const id = made.body.id as number;
    const left = async () => (await t1.get('/api/therapy/custom-modes')).body;

    expect((await t2.delete(`/api/therapy/custom-modes/${id}`)).status).toBe(
      404,
    );
    expect((await c1.delete(`/api/therapy/custom-modes/${id}`)).status).toBe(
      403,
    );
    expect(await left()).toHaveLength(1);

    const res = await t1.delete(`/api/therapy/custom-modes/${id}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    expect(await left()).toEqual([]);
  });

  it('rename-client: меняет только терапевт этого клиента', async () => {
    const res = await t1.post(`/api/therapy/rename-client/${code}`, {
      alias: 'Псевдоним',
    });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ ok: true });

    const foreign = await t2.post(`/api/therapy/rename-client/${code}`, {
      alias: 'Чужой',
    });
    expect([403, 404]).toContain(foreign.status);
    const client = await c1.post(`/api/therapy/rename-client/${code}`, {
      alias: 'Сам',
    });
    expect([403, 404]).toContain(client.status);

    const clients = JSON.stringify((await t1.get('/api/therapy/clients')).body);
    expect(clients).toContain('Псевдоним');
    expect(clients).not.toContain('Чужой');
  });

  it('become-therapist отключён: 410, роль не меняется', async () => {
    const res = await applicant.post('/api/therapy/become-therapist');
    expect(res.status).toBe(410);
    const user = await prisma.user.findUnique({ where: { id: APPLICANT } });
    expect(user?.role).toBe('CLIENT');
  });

  it('request: заявку видит только подавший', async () => {
    const sent = await applicant.post('/api/therapy/request', {
      fullName: 'Е2Е Заявитель',
      qualification: 'психолог',
      contacts: 'e2e@example.com',
    });
    expect(sent.status).toBe(201);
    const mine = await applicant.get('/api/therapy/request');
    expect(mine.status).toBe(200);
    expect(mine.body).toMatchObject({ status: 'pending' });
    const other = await c1.get('/api/therapy/request');
    expect(other.status).toBe(200);
    expect(other.text).not.toContain('Заявитель');
    expect(other.body).toEqual({});
  });

  it('therapist-view: только терапевту и только себе', async () => {
    const mode = async (id: bigint) =>
      (await prisma.user.findUnique({ where: { id } }))?.therapistMode;
    const otherBefore = await mode(T2);

    const res = await t1.post('/api/therapy/therapist-view', { on: true });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ ok: true });
    expect(await mode(T1)).toBe(true);
    expect(await mode(T2)).toBe(otherBefore);
    const client = await c1.post('/api/therapy/therapist-view', { on: true });
    expect(client.status).toBe(403);
    expect(await mode(C1)).not.toBe(true);
  });

  it('diary и client-history: только терапевту этого клиента', async () => {
    await c1.post('/api/diary/gratitude', {
      date: '2026-07-20',
      items: ['секрет клиента'],
    });
    await c1.post('/api/rating', { needId: 'attachment', value: 7 });

    const diary = await t1.get(`/api/therapy/client/${code}/diary`);
    expect(diary.status).toBe(200);
    expect(JSON.stringify(diary.body)).toContain('секрет клиента');
    const history = await t1.get(`/api/therapy/client-history/${code}`);
    expect(history.status).toBe(200);
    expect(history.body[0].ratings).toMatchObject({ attachment: 7 });

    for (const who of [t2, c1]) {
      const d = await who.get(`/api/therapy/client/${code}/diary`);
      const h = await who.get(`/api/therapy/client-history/${code}`);
      for (const res of [d, h]) {
        expect([403, 404]).toContain(res.status);
        expect(JSON.stringify(res.body)).not.toContain('секрет');
      }
    }
  });
});
