// Таймаут у клиента не говорит, записал ли сервер: повтор с тем же ключом
// (Idempotency-Key) обязан вернуть уже созданную запись, а не вторую.
// Держит это @unique в Postgres — фейк его не знает, поэтому только живая база.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';

const describeOnRealDb =
  process.env.E2E_REAL_DB === '1' ? describe : describe.skip;

const PRACTICES = '/api/practices?needId=attachment';
const CASES: Array<{ post: string; list: string; body: object }> = [
  {
    post: '/api/diary/schema',
    list: '/api/diary/schema',
    body: { trigger: 'Опять промолчал', emotions: [], schemaIds: [] },
  },
  {
    post: '/api/diary/mode',
    list: '/api/diary/mode',
    body: { modeId: 'vulnerable_child', situation: 'тишина в ответ' },
  },
  {
    post: '/api/practices',
    list: PRACTICES,
    body: { needId: 'attachment', text: 'Позвонить другу' },
  },
  {
    post: '/api/plan',
    list: '/api/plan/pending',
    body: {
      needId: 'attachment',
      practiceText: 'Позвонить другу',
      reminderLocalHour: 13,
    },
  },
  {
    post: '/api/belief-checks',
    list: '/api/belief-checks',
    body: { belief: 'Я лишний', evidenceFor: ['а'], evidenceAgainst: ['б'] },
  },
  { post: '/api/letters', list: '/api/letters', body: { text: 'Привет' } },
  {
    post: '/api/flashcards',
    list: '/api/flashcards',
    body: { modeId: 'vulnerable_child', needId: 'attachment' },
  },
  {
    post: '/api/phrase-checks',
    list: '/api/phrase-checks',
    body: { phrase: 'Соберись', marks: [] },
  },
];

describeOnRealDb('e2e: повтор создающего запроса не дублирует запись', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];
  const A = 4_200_000_000_000_061n;
  const B = 4_200_000_000_000_062n;
  let n = 0;
  const newKey = () => (++n).toString(16).padStart(32, '0');

  const auth = (user: bigint, r: request.Test) =>
    r.set(
      'Authorization',
      `Bearer ${signAccessToken(user, process.env.JWT_SECRET as string)}`,
    );
  const post = (user: bigint, url: string, body: object, key?: string) => {
    const r = auth(user, request(app.getHttpServer()).post(url));
    if (key) void r.set('Idempotency-Key', key);
    return r.send(body);
  };
  const list = async (user: bigint, url: string) =>
    (await auth(user, request(app.getHttpServer()).get(url))).body as object[];

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
  });
  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, [A, B]);
    await app.close();
  });
  beforeEach(async () => {
    await cleanupOwnershipFixtures(prisma, [A, B]);
    await prisma.user.create({ data: { id: A } });
    await prisma.user.create({ data: { id: B } });
  });

  it.each(CASES)('$post', async ({ post: url, list: read, body }) => {
    const key = newKey();
    const first = await post(A, url, body, key);
    expect(first.status).toBe(201);
    const again = await post(A, url, body, key);
    expect(again.status).toBe(201);
    expect(again.body).toEqual(first.body);
    expect(first.body).not.toHaveProperty('requestKey');
    expect(await list(A, read)).toHaveLength(1);
    // Новый ключ — такая же запись нарочно.
    await post(A, url, body, newKey());
    expect(await list(A, read)).toHaveLength(2);
  });

  it('два одновременных запроса с одним ключом — одна запись', async () => {
    const { post: url, body } = CASES[0];
    const key = newKey();
    const both = await Promise.all([1, 2].map(() => post(A, url, body, key)));
    expect(both.map((r) => r.status)).toEqual([201, 201]);
    expect(await list(A, url)).toHaveLength(1);
  });

  it('чужой ключ не отдаёт чужую запись', async () => {
    const { post: url, body } = CASES[0];
    const key = newKey();
    await post(A, url, body, key);
    const alien = await post(B, url, body, key);
    expect(alien.status).toBe(409);
    expect(alien.body).not.toHaveProperty('trigger');
  });

  it('повтор плана — одно напоминание; пропавшее в первый раз ставится', async () => {
    const { post: url, body } = CASES[3];
    const key = newKey();
    const queued = () =>
      prisma.scheduledNotification.count({
        where: { userId: A, type: 'practice_reminder' },
      });
    await post(A, url, body, key);
    await post(A, url, body, key);
    expect(await queued()).toBe(1);
    await prisma.scheduledNotification.deleteMany({ where: { userId: A } });
    await post(A, url, body, key);
    expect(await queued()).toBe(1);
    // Другой план на тот же час: напоминание общее, второе не нужно.
    await post(A, url, { ...body, practiceText: 'Другое' }, newKey());
    expect(await queued()).toBe(1);
  });
});
