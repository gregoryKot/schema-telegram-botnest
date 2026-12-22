// e2e: клиент стирает задание бывшего терапевта (DELETE /api/therapy/tasks/:id/former, К5 #1973).
// Терапевт выдал → отказался от роли → клиент убрал → задания нет ни в списке, ни в истории.
// Ownership: чужой пользователь, задание живого терапевта и своя цель — 403, задание на месте.
import { codeFor } from './e2e-support/card-code';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';

describe('e2e: задание бывшего терапевта — клиент убирает', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];
  const secret = () => process.env.JWT_SECRET as string;

  const T1 = 4_000_000_000_000_311n; // уходит из роли
  const T2 = 4_000_000_000_000_312n; // остаётся
  const C1 = 4_000_000_000_000_313n; // клиент T1
  const C2 = 4_000_000_000_000_314n; // клиент T2, посторонний для C1

  function agentAs(userId: bigint) {
    const token = signAccessToken(userId, secret());
    const auth = (r: request.Test) => r.set('Authorization', `Bearer ${token}`);
    const srv = () => request(app.getHttpServer());
    return {
      get: (url: string) => auth(srv().get(url)),
      post: (url: string, body: object = {}) =>
        auth(srv().post(url)).send(body),
      delete: (url: string) => auth(srv().delete(url)),
    };
  }

  const assign = async (therapist: bigint, client: bigint, text: string) =>
    (
      await agentAs(therapist).post('/api/therapy/tasks', {
        type: 'custom',
        text,
        clientId: await codeFor(prisma, therapist, client),
      })
    ).body.id as number;

  const texts = async (user: bigint) => [
    ...(await agentAs(user).get('/api/therapy/tasks')).body.map(
      (t: { text: string }) => t.text,
    ),
    ...(await agentAs(user).get('/api/therapy/tasks/history')).body.map(
      (t: { text: string }) => t.text,
    ),
  ];

  async function connect(therapist: bigint, client: bigint) {
    const invite = await agentAs(therapist).post('/api/therapy/invite');
    await agentAs(client).post('/api/therapy/join', { code: invite.body.code });
  }

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, [T1, T2, C1, C2]);
    for (const id of [T1, T2])
      await prisma.user.create({ data: { id, role: 'THERAPIST' } });
    for (const id of [C1, C2])
      await prisma.user.create({ data: { id, role: 'CLIENT' } });
    await connect(T1, C1);
    await connect(T2, C2);
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, [T1, T2, C1, C2]);
    await app.close();
  });

  it('пока терапевт жив, клиент задание не стирает; после отказа — стирает', async () => {
    const id = await assign(T1, C1, 'задание от T1');
    const own = (
      await agentAs(C1).post('/api/therapy/tasks', {
        type: 'custom',
        text: 'моя цель',
      })
    ).body.id as number;
    expect(
      (await agentAs(C1).delete(`/api/therapy/tasks/${id}/former`)).status,
    ).toBe(403);
    expect(await texts(C1)).toContain('задание от T1');

    // Открытое задание при уходе терапевта становится личной целью; историей
    // бывшего терапевта остаётся выполненное.
    await prisma.userTask.update({ where: { id }, data: { done: true } });
    expect(
      (await agentAs(T1).delete('/api/therapy/therapist-role')).status,
    ).toBe(200);
    const removable = (await agentAs(C1).get('/api/therapy/tasks/former')).body;
    expect(removable).toEqual([id]);

    // своя цель, чужой пользователь — 403
    expect(
      (await agentAs(C1).delete(`/api/therapy/tasks/${own}/former`)).status,
    ).toBe(403);
    expect(
      (await agentAs(C2).delete(`/api/therapy/tasks/${id}/former`)).status,
    ).toBe(403);
    expect(await texts(C1)).toContain('задание от T1');

    const res = await agentAs(C1).delete(`/api/therapy/tasks/${id}/former`);
    expect([res.status, res.body]).toEqual([200, { ok: true }]);
    expect(await texts(C1)).not.toContain('задание от T1');
    expect(await texts(C1)).toContain('моя цель');
  });

  it('задание живого терапевта чужого клиента не стирается', async () => {
    const id = await assign(T2, C2, 'задание от T2');
    expect(
      (await agentAs(C2).delete(`/api/therapy/tasks/${id}/former`)).status,
    ).toBe(403);
    expect(await texts(C2)).toContain('задание от T2');
  });
});
