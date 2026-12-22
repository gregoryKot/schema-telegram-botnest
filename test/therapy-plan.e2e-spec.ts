// e2e-смок ownership плана работы (issue 1337, часть 1): терапевт ведёт план
// своего клиента; чужой терапевт и сам клиент плана не читают и не пишут,
// чужому клиенту пункт не добавить, отвязка клиента стирает его пункты.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';
import { codeFor } from './e2e-support/card-code';

describe('e2e smoke: план работы с клиентом — ownership', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const T1 = 4_000_000_000_000_061n;
  const T2 = 4_000_000_000_000_062n;
  const C1 = 4_000_000_000_000_063n;
  const C2 = 4_000_000_000_000_064n; // клиент T2, для T1 — чужой
  const ALL_USER_IDS = [T1, T2, C1, C2];
  let K1: string; // коды карточек: свои и «чужие» (кода нет)
  let K2: string;
  let X1: string;
  let X2: string;
  let N1: string;

  function agentAs(userId: bigint) {
    const token = signAccessToken(userId, process.env.JWT_SECRET as string);
    const auth = (r: request.Test) => r.set('Authorization', `Bearer ${token}`);
    const http = () => request(app.getHttpServer());
    return {
      get: (url: string) => auth(http().get(url)),
      post: (url: string, body: object = {}) =>
        auth(http().post(url)).send(body),
      patch: (url: string, body: object = {}) =>
        auth(http().patch(url)).send(body),
      delete: (url: string) => auth(http().delete(url)),
    };
  }

  async function connect(therapist: bigint, client: bigint) {
    const invite = await agentAs(therapist).post('/api/therapy/invite');
    expect(invite.status).toBeLessThan(300);
    const join = await agentAs(client).post('/api/therapy/join', {
      code: invite.body.code,
    });
    expect(join.body).toEqual({ ok: true });
  }

  const item = { rubric: 'cognitive', text: 'проверка убеждений' };
  let itemId: number;

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, ALL_USER_IDS);
    for (const id of [T1, T2])
      await prisma.user.create({ data: { id, role: 'THERAPIST' } });
    for (const id of [C1, C2])
      await prisma.user.create({ data: { id, role: 'CLIENT' } });
    await connect(T1, C1);
    await connect(T2, C2);
    K1 = await codeFor(prisma, T1, C1);
    K2 = await codeFor(prisma, T2, C2);
    X1 = await codeFor(prisma, T2, C1);
    X2 = await codeFor(prisma, T1, C2);
    N1 = await codeFor(prisma, C1, C1);

    const created = await agentAs(T1).post('/api/therapy/plan', {
      ...item,
      clientIds: [K1],
      sourceAddress: 'schema:abandonment/cognitive',
    });
    expect(created.status).toBe(201);
    itemId = created.body.items[0].id as number;
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL_USER_IDS);
    await app.close();
  });

  it('терапевт видит свой пункт открытым текстом, в базе текст зашифрован', async () => {
    const res = await agentAs(T1).get(`/api/therapy/plan/${K1}`);
    expect(res.status).toBe(200);
    expect(res.body[0]).not.toHaveProperty('clientId'); // Т8 (В)
    expect(res.body).toEqual([
      expect.objectContaining({
        ...item,
        id: itemId,
        status: 'planned',
        position: 0,
        sourceAddress: 'schema:abandonment/cognitive',
        source: null,
        taskId: null,
      }),
    ]);
    const row = await prisma.therapyPlanItem.findFirst({
      where: { id: itemId },
    });
    expect(row?.text).not.toBe(item.text);
  });

  it('чужой терапевт не читает план и не трогает пункт по id', async () => {
    const t2 = agentAs(T2);
    expect((await t2.get(`/api/therapy/plan/${X1}`)).status).toBe(404);
    const patch = await t2.patch(`/api/therapy/plan/items/${itemId}`, {
      status: 'done',
    });
    expect(patch.status).toBe(404);
    expect((await t2.delete(`/api/therapy/plan/items/${itemId}`)).status).toBe(
      404,
    );
    const order = await t2.post(`/api/therapy/plan/order/${X1}`, {
      ids: [itemId],
    });
    expect(order.status).toBe(404);
    const mine = await agentAs(T1).get(`/api/therapy/plan/${K1}`);
    expect(mine.body[0].status).toBe('planned');
  });

  it('чужому клиенту пункт не добавить — даже вместе со своим', async () => {
    const res = await agentAs(T1).post('/api/therapy/plan', {
      ...item,
      clientIds: [K1, X2],
    });
    expect(res.status).toBe(404);
    expect(
      await prisma.therapyPlanItem.count({ where: { clientId: C2 } }),
    ).toBe(0);
    const mine = await agentAs(T1).get(`/api/therapy/plan/${K1}`);
    expect(mine.body).toHaveLength(1);
  });

  it('клиент плана не видит и не пишет', async () => {
    const c1 = agentAs(C1);
    expect((await c1.get(`/api/therapy/plan/${N1}`)).status).toBe(404);
    const res = await c1.post('/api/therapy/plan', {
      ...item,
      clientIds: [K1],
    });
    expect(res.status).toBe(404);
  });

  it('тело вне DTO — 400', async () => {
    const t1 = agentAs(T1);
    const bad = [
      { ...item, clientIds: [] },
      { ...item, rubric: 'unknown', clientIds: [K1] },
      { ...item, text: '   ', clientIds: [K1] },
      { ...item, sourceAddress: 'tab:safety/text', clientIds: [K1] },
    ];
    for (const body of bad)
      expect((await t1.post('/api/therapy/plan', body)).status).toBe(400);
    const empty = await t1.patch(`/api/therapy/plan/items/${itemId}`, {});
    expect(empty.status).toBe(400);
  });

  it('итоги сессии: отмеченный пункт попадает в plan-work, planned → active; чужой пункт не сохраняется', async () => {
    const t1 = agentAs(T1);
    const foreign = await agentAs(T2).post('/api/therapy/plan', {
      ...item,
      clientIds: [K2],
    });
    const foreignId = foreign.body.items[0].id as number;

    const saved = await t1.post(`/api/therapy/notes/${K1}`, {
      date: '2026-01-05',
      text: 'работали с пунктом',
      planItemIds: [itemId, itemId, foreignId],
    });
    expect(saved.status).toBe(201);
    expect(saved.body.planItemIds).toEqual([itemId]);

    const found = await t1.get(`/api/therapy/notes/${K1}/plan-work`);
    expect(found.status).toBe(200);
    expect(found.body).toEqual({
      entries: [
        { noteId: saved.body.id, date: '2026-01-05', planItemIds: [itemId] },
      ],
    });
    const plan = await t1.get(`/api/therapy/plan/${K1}`);
    expect(plan.body[0].status).toBe('active');
    const theirs = await agentAs(T2).get(`/api/therapy/plan/${K2}`);
    expect(theirs.body[0].status).toBe('planned');

    const t2 = agentAs(T2);
    expect((await t2.get(`/api/therapy/notes/${X1}/plan-work`)).status).toBe(
      404,
    );
    expect(
      (
        await t1.post(`/api/therapy/notes/${K1}`, {
          date: '2026-01-06',
          text: 'x',
          planItemIds: [0],
        })
      ).status,
    ).toBe(400);
  });

  it('правка, порядок и удаление у владельца; отвязка клиента стирает пункты', async () => {
    const t1 = agentAs(T1);
    const patch = await t1.patch(`/api/therapy/plan/items/${itemId}`, {
      status: 'active',
      text: 'новый текст',
    });
    expect(patch.status).toBe(200);
    expect(patch.body).toMatchObject({ status: 'active', text: 'новый текст' });

    const second = await t1.post('/api/therapy/plan', {
      rubric: 'custom',
      text: 'свой пункт',
      clientIds: [K1],
    });
    const secondId = second.body.items[0].id as number;
    const order = await t1.post(`/api/therapy/plan/order/${K1}`, {
      ids: [secondId, itemId],
    });
    expect(order.body).toEqual({ ok: true });
    const list = await t1.get(`/api/therapy/plan/${K1}`);
    expect(list.body.map((i: { id: number }) => i.id)).toEqual([
      secondId,
      itemId,
    ]);

    const del = await t1.delete(`/api/therapy/plan/items/${secondId}`);
    expect(del.body).toEqual({ ok: true });

    const removed = await t1.delete(`/api/therapy/clients/${K1}`);
    expect(removed.status).toBeLessThan(300);
    expect(
      await prisma.therapyPlanItem.count({ where: { therapistId: T1 } }),
    ).toBe(0);
  });
});
