// e2e-смок ownership личных шаблонов пути: терапевт видит и правит только свои;
// чужой терапевт — пустой список и 404; клиент (не терапевт) — 403.
import { INestApplication } from '@nestjs/common';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { agentAs as agent } from './e2e-support/agent';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';
import { codeFor } from './e2e-support/card-code';

describe('e2e smoke: личные шаблоны пути — ownership', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const [T1, T2, C1] = [81n, 82n, 83n].map((n) => 4_000_000_000_000_000n + n);
  const ALL_USER_IDS = [T1, T2, C1];

  const agentAs = (userId: bigint) => agent(app, userId);

  let templateId: number;
  let K1: string;

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, ALL_USER_IDS);
    for (const id of [T1, T2])
      await prisma.user.create({ data: { id, role: 'THERAPIST' } });
    await prisma.user.create({ data: { id: C1, role: 'CLIENT' } });
    const invite = await agentAs(T1).post('/api/therapy/invite');
    await agentAs(C1).post('/api/therapy/join', { code: invite.body.code });
    K1 = await codeFor(prisma, T1, C1);
    const path = await agentAs(T1).post(`/api/therapy/path/${K1}`, {
      startDate: '2026-11-02',
      phases: [{ name: 'Оценка', weeks: 4 }],
    });
    expect(path.status).toBe(201);
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL_USER_IDS);
    await app.close();
  });

  it('сохранил → нашёл; чужому терапевту список пуст', async () => {
    const made = await agentAs(T1).post('/api/therapy/path-templates', {
      name: 'Мой шаблон',
      clientId: K1,
    });
    expect(made.status).toBe(201);
    expect(made.body).toMatchObject({
      name: 'Мой шаблон',
      body: { v: 1, phases: [{ name: 'Оценка', weeks: 4, items: [] }] },
    });
    templateId = made.body.id;
    const mine = await agentAs(T1).get('/api/therapy/path-templates');
    expect(mine.body.templates.map((t: { id: number }) => t.id)).toEqual([
      templateId,
    ]);
    const theirs = await agentAs(T2).get('/api/therapy/path-templates');
    expect(theirs.body).toEqual({ templates: [] });
  });

  it('чужой шаблон: переименование и удаление — 404, свой остаётся', async () => {
    const patched = await agentAs(T2).patch(
      `/api/therapy/path-templates/${templateId}`,
      { name: 'Взлом' },
    );
    expect(patched.status).toBe(404);
    const removed = await agentAs(T2).delete(
      `/api/therapy/path-templates/${templateId}`,
    );
    expect(removed.status).toBe(404);
    const mine = await agentAs(T1).get('/api/therapy/path-templates');
    expect(mine.body.templates[0].name).toBe('Мой шаблон');
  });

  it('чужой клиент и клиент-не-терапевт', async () => {
    const foreign = await agentAs(T2).post('/api/therapy/path-templates', {
      name: 'x',
      clientId: await codeFor(prisma, T2, C1),
    });
    expect(foreign.status).toBe(404);
    expect((await agentAs(C1).get('/api/therapy/path-templates')).status).toBe(
      403,
    );
  });

  it('удалил → нет в списке', async () => {
    const res = await agentAs(T1).delete(
      `/api/therapy/path-templates/${templateId}`,
    );
    expect(res.status).toBeLessThan(300);
    const mine = await agentAs(T1).get('/api/therapy/path-templates');
    expect(mine.body.templates).toEqual([]);
  });
});
