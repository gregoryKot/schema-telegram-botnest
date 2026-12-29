// e2e-смок ownership «Полной концептуализации» (#2681): терапевт пишет и читает
// документ своего клиента; чужой терапевт и сам клиент — нет; в базе шифротекст.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';
import { codeFor } from './e2e-support/card-code';

describe('e2e smoke: полная концептуализация — ownership', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const T1 = 4_000_000_000_000_081n;
  const T2 = 4_000_000_000_000_082n;
  const C1 = 4_000_000_000_000_083n;
  const ALL_USER_IDS = [T1, T2, C1];
  let K1: string; // код карточки C1 у T1

  function agentAs(userId: bigint) {
    const token = signAccessToken(userId, process.env.JWT_SECRET as string);
    const auth = (r: request.Test) => r.set('Authorization', `Bearer ${token}`);
    const http = () => request(app.getHttpServer());
    return {
      get: (url: string) => auth(http().get(url)),
      post: (url: string, body: object = {}) =>
        auth(http().post(url)).send(body),
      put: (url: string, body: object) => auth(http().put(url)).send(body),
    };
  }

  const url = () => `/api/therapy/full-concept/${K1}`;
  const person = { age: '34', reasonNow: 'тревога перед встречами' };
  const life = { problems: [{ id: 'p1', text: 'не спит' }] };

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, ALL_USER_IDS);
    for (const id of [T1, T2])
      await prisma.user.create({ data: { id, role: 'THERAPIST' } });
    await prisma.user.create({ data: { id: C1, role: 'CLIENT' } });
    const invite = await agentAs(T1).post('/api/therapy/invite');
    await agentAs(C1).post('/api/therapy/join', { code: invite.body.code });
    K1 = await codeFor(prisma, T1, C1);
  });

  afterAll(async () => {
    await prisma.fullConcept.deleteMany({ where: { therapistId: T1 } });
    await cleanupOwnershipFixtures(prisma, ALL_USER_IDS);
    await app.close();
  });

  it('пусто → сохранил → нашёл; в базе шифротекст, концептуализация не тронута', async () => {
    const t1 = agentAs(T1);
    const empty = await t1.get(url());
    expect(empty.body).toEqual({ data: {}, version: null, unreadable: false });

    const saved = await t1.put(url(), { baseVersion: null, patch: { person } });
    expect(saved.status).toBe(200);
    expect(saved.body).toMatchObject({ data: { person }, unreadable: false });
    expect((await t1.get(url())).body).toEqual(saved.body);

    const row = await prisma.fullConcept.findFirst({
      where: { therapistId: T1, clientId: C1 },
    });
    expect(typeof row?.data).toBe('string');
    expect(row?.data).not.toContain('тревога');
    expect(
      await prisma.clientConceptualization.findFirst({
        where: { therapistId: T1, clientId: C1 },
      }),
    ).toBeNull();
  });

  it('вторая глава не стирает первую; старая версия — 409', async () => {
    const t1 = agentAs(T1);
    const { version } = (await t1.get(url())).body;
    const next = await t1.put(url(), { baseVersion: version, patch: { life } });
    expect(next.body.data).toEqual({ person, life });
    const stale = await t1.put(url(), { baseVersion: null, patch: { life } });
    expect(stale.status).toBe(409);
  });

  it('тело вне формы — 400', async () => {
    const t1 = agentAs(T1);
    const res = await t1.put(url(), {
      baseVersion: null,
      patch: { person: { age: 'я'.repeat(201) } },
    });
    expect(res.status).toBe(400);
  });

  it('супервизия: сохранил → нашёл; в базе шифротекст, клиенту не отдаётся', async () => {
    const t1 = agentAs(T1);
    const { version } = (await t1.get(url())).body;
    const supervision = {
      items: [{ id: 's1', date: '2026-12-29', advice: 'держать паузу' }],
    };
    const work = { hard: 'спешу с советами' };
    const patch = { supervision, work };
    await t1.put(url(), { baseVersion: version, patch }).expect(200);
    expect((await t1.get(url())).body.data).toMatchObject(patch);
    const row = await prisma.fullConcept.findFirst({
      where: { therapistId: T1, clientId: C1 },
    });
    expect(row?.data).not.toContain('паузу');
    for (const path of ['/api/therapy/my-concept', '/api/account/export']) {
      const res = await agentAs(C1).get(path);
      expect(JSON.stringify([path, res.body])).not.toMatch(/паузу|советами/);
    }
  });

  it('чужой терапевт и сам клиент не читают и не пишут', async () => {
    const before = (await agentAs(T1).get(url())).body;
    const body = { baseVersion: before.version, patch: { person: {} } };
    for (const id of [T2, C1]) {
      // Кода этой пары у них нет — адрес T1 для них «клиент не найден».
      expect((await agentAs(id).get(url())).status).toBe(404);
      expect((await agentAs(id).put(url(), body)).status).toBe(404);
    }
    expect((await agentAs(T1).get(url())).body).toEqual(before);
  });
});
