// e2e ownership: схема случая клиенту (тумблер «Показать клиенту»).
// PATCH /api/therapy/conceptualization/:clientId/share — только терапевт ЭТОЙ
// связи; GET /api/therapy/my-concept — клиенту только своя схема, только пока
// показ включён, и только видом клиента (без истоков, задач терапии, рабочих
// полей, истории и отметок «Делали сегодня» — журнала терапевта, #995). Две пары терапевт/клиент: T1–C1 и T2–C2. Гоняется на
// фейковой Prisma (джоба backend) и на живом Postgres (джоба migrations).
import { cardOf } from './e2e-support/card-ids';
import { codeFor } from './e2e-support/card-code';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';

describe('e2e ownership: схема случая клиенту (concept share)', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const T1 = 4_300_000_000_000_001n;
  const C1 = 4_300_000_000_000_002n;
  const T2 = 4_300_000_000_000_003n;
  const C2 = 4_300_000_000_000_004n;
  const ALL = [T1, C1, T2, C2];
  let K1: string; // код карточки C1 у T1; X1 — у T2, N1 — у C1 (кодов нет)
  let X1: string;
  let N1: string;
  // Отметки техник: проходят DTO целиком, терапевт их видит, клиент — нет.
  const DONE = [{ techniqueId: 'chairwork', day: '2026-11-05' }];

  const agentAs = (userId: bigint) => {
    const token = signAccessToken(userId, process.env.JWT_SECRET as string);
    const auth = (r: request.Test) => r.set('Authorization', `Bearer ${token}`);
    const http = () => request(app.getHttpServer());
    return {
      get: (url: string) => auth(http().get(url)),
      post: (url: string, body: object = {}) =>
        auth(http().post(url)).send(body),
      patch: (url: string, body: object = {}) =>
        auth(http().patch(url)).send(body),
    };
  };

  async function connect(therapist: bigint, client: bigint) {
    const invite = await agentAs(therapist).post('/api/therapy/invite');
    expect(invite.status).toBeLessThan(300);
    const join = await agentAs(client).post('/api/therapy/join', {
      code: invite.body.code,
    });
    expect(join.status).toBeLessThan(300);
  }

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, ALL);
    await prisma.user.create({ data: { id: T1, role: 'THERAPIST' } });
    await prisma.user.create({ data: { id: C1, role: 'CLIENT' } });
    await prisma.user.create({ data: { id: T2, role: 'THERAPIST' } });
    await prisma.user.create({ data: { id: C2, role: 'CLIENT' } });
    await connect(T1, C1);
    await connect(T2, C2);
    K1 = await codeFor(prisma, T1, C1);
    X1 = await codeFor(prisma, T2, C1);
    N1 = await codeFor(prisma, C1, C1);
    const saved = await agentAs(T1).post(
      `/api/therapy/conceptualization/${K1}`,
      {
        schemaIds: ['abandonment'],
        modeIds: ['vulnerable_child'],
        concernIds: ['anxiety'],
        earlyExperience: 'ИСТОКИ: мама уходила',
        goals: 'ЗАДАЧА ТЕРАПИИ: опора',
        modeTransitions: 'Страх → уход в себя',
        modeLinks: [
          {
            modeId: 'vulnerable_child',
            alias: 'Маленькая',
            schemaIds: ['abandonment'],
            needIds: ['attachment'],
            origin: 'ИСТОКИ режима',
            manifest: 'Страшно',
            strategy: 'ЗАДАЧА ТЕРАПИИ режима',
            done: DONE,
          },
        ],
        schemaLinks: [
          {
            schemaId: 'abandonment',
            belief: 'Меня бросят',
            origin: 'ИСТОКИ схемы',
            needIds: ['attachment'],
            coping: ['surrender'],
            done: DONE,
          },
        ],
      },
    );
    expect(saved.status).toBeLessThan(300);
    // ValidationPipe({ whitelist: true }) отметки не вырезал: терапевт их читает.
    expect(saved.body.modeLinks[0].done).toEqual(DONE);
    expect(saved.body.schemaLinks[0].done).toEqual(DONE);
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL);
    await app.close();
  });

  // Код карточки C1 из списка клиентов: тем же concept-index адресует клиента (Т8).
  const codeOfC1 = async () => {
    const res = await agentAs(T1).get('/api/therapy/clients');
    return (await cardOf(prisma, res.body, C1))?.urlCode;
  };

  it('concept-index: терапевт видит своего клиента, чужой — нет, клиент — 403', async () => {
    const mine = await agentAs(T1).get('/api/therapy/concept-index');
    expect(mine.status).toBe(200);
    expect(mine.body.clients).toEqual([
      {
        urlCode: await codeOfC1(),
        modeIds: ['vulnerable_child'],
        schemaIds: ['abandonment'],
        concernIds: ['anxiety'],
        planSources: [],
      },
    ]);
    const other = await agentAs(T2).get('/api/therapy/concept-index');
    expect(other.body.clients).toEqual([]);
    expect((await agentAs(C1).get('/api/therapy/concept-index')).status).toBe(
      403,
    );
  });

  it('concept-index: заголовок пункта плана — своему терапевту, чужому — нет', async () => {
    const made = await agentAs(T1).post('/api/therapy/plan', {
      clientIds: [K1],
      rubric: 'cognitive',
      text: 'Карающий Критик\nподробности',
    });
    expect(made.status).toBe(201);
    const mine = await agentAs(T1).get('/api/therapy/concept-index');
    expect(mine.body.titles).toContainEqual({
      urlCode: await codeOfC1(),
      kind: 'plan',
      id: made.body.items[0].id,
      title: 'Карающий Критик',
    });
    const other = await agentAs(T2).get('/api/therapy/concept-index');
    expect(other.body.titles).toEqual([]);
  });

  it('пункт плана из справочника → адрес в concept-index своего терапевта, чужому — нет', async () => {
    const created = await agentAs(T1).post('/api/therapy/plan', {
      clientIds: [K1],
      rubric: 'cognitive',
      text: 'Пункт из справочника',
      sourceAddress: 'technique:chairwork/when',
    });
    expect(created.status).toBe(201);
    const mine = await agentAs(T1).get('/api/therapy/concept-index');
    expect(mine.body.clients[0].planSources).toEqual([
      { sourceAddress: 'technique:chairwork/when', source: null },
    ]);
    const other = await agentAs(T2).get('/api/therapy/concept-index');
    expect(other.body.clients).toEqual([]);
  });

  it('дописал запрос из справочника → concept-index его видит; повтор без дубля; чужой терапевт — 404', async () => {
    const url = `/api/therapy/conceptualization/${K1}/append`;
    expect((await agentAs(T1).post(url, { concernIds: ['bpd'] })).status).toBe(
      201,
    );
    await agentAs(T1).post(url, { concernIds: ['bpd'] });
    const idx = await agentAs(T1).get('/api/therapy/concept-index');
    expect(idx.body.clients[0].concernIds).toEqual(['anxiety', 'bpd']);
    expect((await agentAs(T2).post(url, { concernIds: ['ocd'] })).status).toBe(
      404,
    );
  });

  it('по умолчанию схема не показана: клиенту 404, в «Мой терапевт» строки нет', async () => {
    expect((await agentAs(C1).get('/api/therapy/my-concept')).status).toBe(404);
    const rel = await agentAs(C1).get('/api/therapy/relation');
    expect(rel.body.conceptSharedAt ?? null).toBeNull();
  });

  it('чужой терапевт не включит показ (404), клиент — тоже (404), кривое тело — 400', async () => {
    expect(
      (
        await agentAs(T2).patch(`/api/therapy/conceptualization/${X1}/share`, {
          shared: true,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await agentAs(C1).patch(`/api/therapy/conceptualization/${N1}/share`, {
          shared: true,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await agentAs(T1).patch(`/api/therapy/conceptualization/${K1}/share`, {
          shared: 'yes',
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await agentAs(T1).patch(
          `/api/therapy/conceptualization/${K1}/share`,
          {},
        )
      ).status,
    ).toBe(400);
    expect((await agentAs(C1).get('/api/therapy/my-concept')).status).toBe(404);
  });

  it('терапевт связи включил — клиент видит схему без истоков, задач терапии и истории', async () => {
    const on = await agentAs(T1).patch(
      `/api/therapy/conceptualization/${K1}/share`,
      { shared: true },
    );
    expect(on.status).toBe(200);
    expect(on.body.sharedWithClientAt).toEqual(expect.any(String));

    const mine = await agentAs(C1).get('/api/therapy/my-concept');
    expect(mine.status).toBe(200);
    // Только белый список (updatedAt фейк-Prisma этой таблице не ставит — на
    // живом Postgres он есть, поэтому сверка «не шире списка», а не равенство).
    const allowed = [
      'modeIds',
      'modeLinks',
      'modeTransitions',
      'schemaIds',
      'schemaLinks',
      'sharedWithClientAt',
      'updatedAt',
    ];
    expect(Object.keys(mine.body).filter((k) => !allowed.includes(k))).toEqual(
      [],
    );
    expect(mine.body).toMatchObject({
      schemaIds: ['abandonment'],
      modeIds: ['vulnerable_child'],
      modeTransitions: 'Страх → уход в себя',
    });
    expect(mine.body.modeLinks).toEqual([
      {
        modeId: 'vulnerable_child',
        alias: 'Маленькая',
        schemaIds: ['abandonment'],
        needIds: ['attachment'],
        manifest: 'Страшно',
      },
    ]);
    expect(mine.body.schemaLinks).toEqual([
      {
        schemaId: 'abandonment',
        belief: 'Меня бросят',
        needIds: ['attachment'],
        coping: ['surrender'],
      },
    ]);
    expect(JSON.stringify(mine.body)).not.toMatch(
      /ИСТОКИ|ЗАДАЧА ТЕРАПИИ|chairwork/,
    );

    const rel = await agentAs(C1).get('/api/therapy/relation');
    expect(rel.body.conceptSharedAt).toBe(on.body.sharedWithClientAt);
    // Терапевт видит положение тумблера в своей концептуализации.
    const own = await agentAs(T1).get(`/api/therapy/conceptualization/${K1}`);
    expect(own.body.sharedWithClientAt).toBe(on.body.sharedWithClientAt);
  });

  it('клиент другой связи чужую схему не получает (404)', async () => {
    expect((await agentAs(C2).get('/api/therapy/my-concept')).status).toBe(404);
  });

  it('терапевт выключил — клиент сразу перестаёт видеть', async () => {
    const off = await agentAs(T1).patch(
      `/api/therapy/conceptualization/${K1}/share`,
      { shared: false },
    );
    expect(off.status).toBe(200);
    expect(off.body.sharedWithClientAt).toBeNull();
    expect((await agentAs(C1).get('/api/therapy/my-concept')).status).toBe(404);
    const own = await agentAs(T1).get(`/api/therapy/conceptualization/${K1}`);
    expect(own.body.sharedWithClientAt ?? null).toBeNull();
  });

  // Показ — не правка содержимого: версия строки, от которой вкладка считает
  // патч, не двигается, и её следующее сохранение идёт без 409 и перечитывания.
  it('тумблер не двигает версию строки: сохранение вкладки от прежней версии проходит', async () => {
    const url = `/api/therapy/conceptualization/${K1}`;
    const before = (await agentAs(T1).get(url)).body.updatedAt as string;
    for (const shared of [true, false]) {
      const r = await agentAs(T1).patch(`${url}/share`, { shared });
      expect(r.status).toBe(200);
    }
    expect((await agentAs(T1).get(url)).body.updatedAt).toBe(before);
    const saved = await agentAs(T1).post(url, {
      baseVersion: before,
      goals: 'ЗАДАЧА ТЕРАПИИ: опора и границы',
    });
    expect(saved.status).toBeLessThan(300);
  });
});
