// e2e-смок ownership пути глазами клиента (#1522): клиент видит только свой путь и только после
// «Показать клиенту»; в ответе — названия фаз и «мы здесь», без целей, заметок и пунктов терапевта.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';

describe('e2e smoke: путь терапии у клиента — ownership', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const T1 = 4_000_000_000_000_081n;
  const T2 = 4_000_000_000_000_082n;
  const C1 = 4_000_000_000_000_083n;
  const C2 = 4_000_000_000_000_084n; // клиент T2
  const ALL_USER_IDS = [T1, T2, C1, C2];

  function agentAs(userId: bigint) {
    const token = signAccessToken(userId, process.env.JWT_SECRET as string);
    const auth = (r: request.Test) => r.set('Authorization', `Bearer ${token}`);
    const http = () => request(app.getHttpServer());
    return {
      get: (url: string) => auth(http().get(url)),
      post: (url: string, body: object) => auth(http().post(url)).send(body),
      patch: (url: string, body: object) => auth(http().patch(url)).send(body),
    };
  }

  async function connect(therapist: bigint, client: bigint) {
    const invite = await agentAs(therapist).post('/api/therapy/invite', {});
    const join = await agentAs(client).post('/api/therapy/join', {
      code: invite.body.code,
    });
    expect(join.body).toEqual({ ok: true });
  }

  const body = {
    startDate: '2026-11-02',
    templateId: null,
    phases: [
      { name: 'Оценка', goal: 'тайная цель', weeks: 4, templatePhaseId: null },
      { name: 'Изменения', goal: null, weeks: 24, templatePhaseId: null },
    ],
  };

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, ALL_USER_IDS);
    for (const id of [T1, T2])
      await prisma.user.create({ data: { id, role: 'THERAPIST' } });
    for (const id of [C1, C2])
      await prisma.user.create({ data: { id, role: 'CLIENT' } });
    await connect(T1, C1);
    await connect(T2, C2);
    for (const [t, c] of [
      [T1, C1],
      [T2, C2],
    ] as const)
      expect(
        (await agentAs(t).post(`/api/therapy/path/${c}`, body)).status,
      ).toBe(201);
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL_USER_IDS);
    await app.close();
  });

  it('по умолчанию путь скрыт: клиенту — 404, в «Мой терапевт» pathShown false', async () => {
    expect((await agentAs(C1).get('/api/therapy/my-path')).status).toBe(404);
    const rel = await agentAs(C1).get('/api/therapy/relation');
    expect(rel.body.pathShown).toBe(false);
  });

  it('чужой терапевт и сам клиент показ не включают; тело вне DTO — 400', async () => {
    const url = `/api/therapy/path/${C1}/shown`;
    expect((await agentAs(T2).patch(url, { shown: true })).status).toBe(403);
    expect((await agentAs(C1).patch(url, { shown: true })).status).toBe(403);
    expect((await agentAs(T1).patch(url, { shown: 'true' })).status).toBe(400);
    expect((await agentAs(C1).get('/api/therapy/my-path')).status).toBe(404);
  });

  it('показал → клиент видит фазы и «мы здесь», без рабочего терапевта; скрыл → 404', async () => {
    const t1 = agentAs(T1);
    const on = await t1.patch(`/api/therapy/path/${C1}/shown`, { shown: true });
    expect(on.status).toBe(200);
    expect(on.body.path.shownToClient).toBe(true);
    const first = on.body.path.phases[0].id as number;
    await t1.patch(`/api/therapy/path/phases/${first}`, {
      startedAt: '2026-11-02',
      note: 'тайная заметка',
    });

    const mine = await agentAs(C1).get('/api/therapy/my-path');
    expect(mine.status).toBe(200);
    expect(mine.body).toMatchObject({
      phases: ['Оценка', 'Изменения'],
      current: 0,
      weeks: 28,
    });
    expect(Object.keys(mine.body).sort()).toEqual(
      ['current', 'phases', 'week', 'weeks'].sort(),
    );
    expect(JSON.stringify(mine.body)).not.toMatch(/тайная/);
    expect(
      (await agentAs(C1).get('/api/therapy/relation')).body.pathShown,
    ).toBe(true);
    // Путь C2 не показан — клиент C2 его не видит, хоть путь C1 и открыт.
    expect((await agentAs(C2).get('/api/therapy/my-path')).status).toBe(404);

    await t1.patch(`/api/therapy/path/${C1}/shown`, { shown: false });
    expect((await agentAs(C1).get('/api/therapy/my-path')).status).toBe(404);
  });
});
