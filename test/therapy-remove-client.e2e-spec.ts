// e2e: удаление клиента терапевтом (DELETE /api/therapy/clients/:clientId,
// removeTherapistClient) на ВСЕХ сценариях — HTTP + проверка базы ДО и ПОСЛЕ.
// Родилось из дыры PR #586: диалог обещал стереть «заметки и концептуализацию»,
// а именные карты режимов (ModeMap) оставались — у клиента с аккаунтом они
// всплывали при повторном подключении, у виртуального становились сиротами.
// С 2026-11-05 связь клиента с аккаунтом не удаляется, а завершается (`ended`
// с причиной), открытые задания терапевта становятся личными целями клиента
// (end-client-relations.ts); что видит клиент — test/therapy-relation-end.e2e-spec.ts.
//
// Гоняется дважды: на фейковой Prisma (джоба backend) и на живом Postgres
// (E2E_REAL_DB=1, джоба migrations): фильтрация по паре (therapistId, clientId),
// IS NULL в where и транзакция — как раз то, где фейк уже расходился с базой.
//
// Действующие лица: терапевты A и B, клиент C с аккаунтом (связан и с A, и с B),
// клиент D (только у B), виртуальные V1/V2 (у A) и V3 (у B).
import { cardIds, withIds } from './e2e-support/card-ids';
import { codeFor } from './e2e-support/card-code';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';

const [A, B, C, D, U, E, F] = [1n, 2n, 3n, 4n, 5n, 6n, 7n].map(
  (n) => 4_100_000_000_000n + n,
);
// Сборка мира идёт десятками HTTP-запросов — на живой базе дольше дефолтных 5 с.
jest.setTimeout(60_000);

const ID = (x: bigint) => Number(x);
const FULL = { notes: 1, concept: 1, full: 1, maps: 1, tasks: 1 };
const EMPTY = { notes: 0, concept: 0, full: 0, maps: 0, tasks: 0 };

describe('e2e: терапевт удаляет клиента (все сценарии)', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];
  const virtualIds: bigint[] = []; // отрицательные clientId — для чистки
  const vid: Record<string, bigint> = {};

  const act = (userId: bigint) => {
    const token = signAccessToken(userId, process.env.JWT_SECRET as string);
    const send = (r: request.Test) => r.set('Authorization', `Bearer ${token}`);
    const http = () => request(app.getHttpServer());
    return {
      get: (u: string) => send(http().get(u)),
      post: (u: string, b: object = {}) => send(http().post(u)).send(b),
      del: (u: string) => send(http().delete(u)),
      put: (u: string, b: object) => send(http().put(u)).send(b),
    };
  };
  const ref = (t: bigint, cid: bigint, status: 'active' | 'ended' = 'active') =>
    codeFor(prisma, t, cid, status);
  const rm = async (who: bigint, clientId: bigint) =>
    act(who).del(`/api/therapy/clients/${await ref(who, clientId)}`);

  // Что терапевт t хранит про клиента cid (cid < 0 — виртуальный).
  const data = async (t: bigint, cid: bigint) => ({
    notes: await prisma.therapistNote.count({
      where: { therapistId: t, clientId: cid },
    }),
    concept: await prisma.clientConceptualization.count({
      where: { therapistId: t, clientId: cid },
    }),
    full: await prisma.fullConcept.count({
      where: { therapistId: t, clientId: cid },
    }),
    maps: await prisma.modeMap.count({
      where: { therapistId: t, clientId: cid },
    }),
    tasks: await prisma.userTask.count({
      where: { userId: cid, assignedBy: t },
    }),
  });
  // Живые связи (active/pending): завершённая строка доступа не даёт.
  const LIVE = { in: ['active', 'pending'] };
  const relCount = (t: bigint, cid: bigint) =>
    cid < 0n
      ? prisma.therapyRelation.count({
          where: { id: Number(-cid), therapistId: t },
        })
      : prisma.therapyRelation.count({
          where: { therapistId: t, clientId: cid, status: LIVE },
        });
  // Причины завершённых связей пары — строка остаётся историей.
  const endReasons = async (t: bigint, cid: bigint) =>
    (
      await prisma.therapyRelation.findMany({
        where: { therapistId: t, clientId: cid, status: 'ended' },
      })
    )
      .map((r: { endReason: string | null }) => r.endReason)
      .sort();
  const clientIds = async (t: bigint): Promise<number[]> =>
    (
      await cardIds(prisma, (await act(t).get('/api/therapy/clients')).body)
    ).map(Number);

  async function seed(t: bigint, cid: bigint) {
    const h = act(t);
    const n = await ref(t, cid);
    // Запросы строго по очереди: supertest поднимает сервер при создании
    // запроса и гасит после ответа, параллельные запросы получают ECONNREFUSED.
    const calls = [
      () =>
        h.post(`/api/therapy/notes/${n}`, {
          date: '2026-09-01',
          text: `заметка ${t}/${cid}`,
        }),
      () =>
        h.post(`/api/therapy/conceptualization/${n}`, {
          earlyExperience: `опыт ${t}/${cid}`,
        }),
      () =>
        h.put(`/api/therapy/full-concept/${n}`, {
          baseVersion: null,
          patch: { person: { age: '30' } },
        }),
      () =>
        h.post(`/api/therapy/mode-maps/${n}`, { title: `карта ${t}/${cid}` }),
      () =>
        h.post('/api/therapy/tasks', {
          type: 'custom',
          text: `задание ${t}/${cid}`,
          clientId: n,
        }),
    ];
    for (const call of calls) expect((await call()).status).toBeLessThan(300);
    expect(await data(t, cid)).toEqual(FULL);
  }
  async function connect(t: bigint, client: bigint) {
    const inv = await act(t).post('/api/therapy/invite');
    const join = await act(client).post('/api/therapy/join', {
      code: inv.body.code,
    });
    expect(join.body).toEqual({ ok: true });
  }
  // Вторая связь клиента с ДРУГИМ терапевтом. Через API её больше не создать
  // (аудит 2026-10, T3: join отвечает 409 already_connected), но такие строки
  // остались в базе от прежних версий — удаление/отключение обязано изолировать
  // терапевтов друг от друга и на них. Поэтому строка пишется прямо в БД.
  async function connectLegacySecondTherapist(t: bigint, client: bigint) {
    // Индекс «один активный терапевт на клиента» (Т1) на время спека снят —
    // afterAll возвращает.
    if (process.env.E2E_REAL_DB === '1')
      await prisma.$executeRawUnsafe(
        'DROP INDEX IF EXISTS "TherapyRelation_active_clientId_key"',
      );
    await prisma.therapyRelation.create({
      data: {
        code: `LEGACY-${t}-${client}`,
        therapistId: t,
        clientId: client,
        status: 'active',
      },
    });
  }
  async function addVirtual(t: bigint, name: string) {
    const res = await act(t).post('/api/therapy/clients/virtual', { name });
    const id = BigInt(
      (await withIds(prisma, res.body)).find((c) => c.name === name)!
        .telegramId,
    );
    vid[name] = id;
    virtualIds.push(id);
    return id;
  }

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, [A, B, C, D, U, E, F]);
    for (const [id, role] of [
      [A, 'THERAPIST'],
      [B, 'THERAPIST'],
      [F, 'THERAPIST'],
      [C, 'CLIENT'],
      [D, 'CLIENT'],
      [U, 'CLIENT'],
      [E, 'CLIENT'],
    ] as const)
      await prisma.user.create({ data: { id, role } });

    await connect(A, C);
    await prisma.therapyRelation.updateMany({
      where: { therapistId: A, clientId: C },
      data: { therapistMemo: 'секрет', clientAlias: 'Псевдоним' },
    });
    await connectLegacySecondTherapist(B, C);
    await connect(B, D);
    await addVirtual(A, 'V1');
    await addVirtual(A, 'V2');
    await addVirtual(B, 'V3');
    for (const [t, cid] of [
      [A, C],
      [B, C],
      [B, D],
      [A, vid.V1],
      [A, vid.V2],
      [B, vid.V3],
    ] as const)
      await seed(t, cid);
    // собственные данные клиента C
    await prisma.userSchemaNote.create({
      data: { userId: C, schemaId: 'abandonment' },
    });
    await prisma.rating.create({
      data: { userId: C, date: '2026-09-01', needId: 'safety', value: 7 },
    });
    expect(
      (await act(C).post('/api/therapy/tasks', { type: 'custom', text: 'моё' }))
        .status,
    ).toBeLessThan(300);
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, [
      A,
      B,
      C,
      D,
      U,
      E,
      F,
      ...virtualIds,
    ]);
    if (process.env.E2E_REAL_DB === '1')
      await prisma.$executeRawUnsafe(
        `CREATE UNIQUE INDEX IF NOT EXISTS "TherapyRelation_active_clientId_key"
       ON "TherapyRelation" ("clientId") WHERE "status" = 'active' AND "clientId" IS NOT NULL`,
      );
    await app.close();
  });

  const cOwn = async () => ({
    user: await prisma.user.count({ where: { id: C } }),
    schemaNotes: await prisma.userSchemaNote.count({ where: { userId: C } }),
    ratings: await prisma.rating.count({ where: { userId: C } }),
    selfTasks: await prisma.userTask.count({
      where: { userId: C, assignedBy: null },
    }),
    byA: await prisma.userTask.count({ where: { userId: C, assignedBy: A } }),
    byB: await prisma.userTask.count({ where: { userId: C, assignedBy: B } }),
  });
  const C_OWN = {
    user: 1,
    schemaNotes: 1,
    ratings: 1,
    selfTasks: 1,
    byA: 1,
    byB: 1,
  };

  describe('1. A удаляет C (клиент с аккаунтом)', () => {
    let oldCodeAC = '';
    beforeAll(async () => {
      expect(await relCount(A, C)).toBe(1);
      expect(await cOwn()).toEqual(C_OWN);
      expect(await clientIds(A)).toContain(ID(C));
      oldCodeAC = await ref(A, C);
      const res = await rm(A, C);
      expect([res.status, res.body]).toEqual([200, { ok: true }]);
    });

    it('у A для C исчезли заметки, концептуализация и карты; связь ended с причиной, задание от A — личная цель клиента', async () => {
      expect(await relCount(A, C)).toBe(0);
      expect(await endReasons(A, C)).toEqual(['therapist_removed']);
      expect(await data(A, C)).toEqual(EMPTY);
    });
    it('на завершённой связи нет заметки и псевдонима терапевта, дата конца осталась', async () => {
      const row = await prisma.therapyRelation.findFirst({
        where: { therapistId: A, clientId: C, status: 'ended' },
      });
      expect([row!.therapistMemo, row!.clientAlias]).toEqual([null, null]);
      expect(row!.endedAt).not.toBeNull();
    });
    it('User и собственные данные C целы (дневник-оценка, заметка схемы, своё задание); задание от A стало своим', async () => {
      expect(await cOwn()).toEqual({ ...C_OWN, selfTasks: 2, byA: 0 });
    });
    it('C пропал из списка клиентов A, остальные на месте', async () => {
      const ids = await clientIds(A);
      expect(ids).not.toContain(ID(C));
      expect(ids).toEqual(expect.arrayContaining([ID(vid.V1), ID(vid.V2)]));
    });
    it.each([
      'notes',
      'conceptualization',
      'mode-maps',
      'client-data',
      'tasks/client',
    ])(
      'A больше не читает C через /api/therapy/%s/:id → 404',
      async (route) => {
        expect(
          (await act(A).get(`/api/therapy/${route}/${oldCodeAC}`)).status,
        ).toBe(404);
      },
    );
    it('у B связь с C, заметки, концептуализация, карты и задания целы; B видит C и его данные', async () => {
      expect(await relCount(B, C)).toBe(1);
      expect(await data(B, C)).toEqual(FULL);
      expect(await clientIds(B)).toContain(ID(C));
      const b = act(B);
      const bn = (await b.get(`/api/therapy/notes/${await ref(B, C)}`)).body;
      expect(bn.notes).toHaveLength(1);
      expect(bn.total).toBe(1);
      expect(
        (await b.get(`/api/therapy/conceptualization/${await ref(B, C)}`)).body
          .earlyExperience,
      ).toBe(`опыт ${B}/${C}`);
      expect(
        (await b.get(`/api/therapy/mode-maps/${await ref(B, C)}`)).body,
      ).toHaveLength(1);
      expect(
        (await b.get(`/api/therapy/client-data/${await ref(B, C)}`)).status,
      ).toBe(200);
    });
    it('C в своём кабинете видит только карту B: карта A стёрта, а не просто закрыта', async () => {
      const maps = (await act(C).get('/api/therapy/my-mode-maps')).body;
      expect(maps.map((m: any) => m.title)).toEqual([`карта ${B}/${C}`]);
    });
  });

  describe('2. C подключается к A заново по новому коду', () => {
    // C всё ещё связан с B, поэтому по API join к A теперь отдаёт 409 (аудит
    // 2026-10, T3) — повторную связь с A пишем в БД, как и вторую связь выше.
    beforeAll(() => connectLegacySecondTherapist(A, C));

    it('у A для C пусто: ни заметок, ни концептуализации, ни карт', async () => {
      expect(await relCount(A, C)).toBe(1);
      expect(await data(A, C)).toMatchObject({
        notes: 0,
        concept: 0,
        full: 0,
        maps: 0,
      });
      const a = act(A);
      expect(
        (await a.get(`/api/therapy/notes/${await ref(A, C)}`)).body,
      ).toEqual({
        notes: [],
        total: 0,
      });
      expect(
        (await a.get(`/api/therapy/mode-maps/${await ref(A, C)}`)).body,
      ).toEqual([]);
      const concept = await a.get(
        `/api/therapy/conceptualization/${await ref(A, C)}`,
      );
      expect([concept.status, concept.body.earlyExperience]).toEqual([
        200,
        undefined,
      ]);
    });
    // Было (до 2026-11-05): задание от A оставалось с assignedBy = A, и после
    // повторного join A снова видел его в tasks/client. Теперь при удалении
    // оно стало личной целью C — бывшему терапевту не возвращается.
    it('старое задание, назначенное A, после повторного подключения у A не всплывает', async () => {
      const tasks = await act(A).get(
        `/api/therapy/tasks/client/${await ref(A, C)}`,
      );
      expect([tasks.status, tasks.body.length]).toEqual([200, 0]);
    });
  });

  describe('3. A удаляет V1 (виртуального)', () => {
    let oldV1 = '';
    beforeAll(async () => {
      expect(await data(A, vid.V1)).toEqual(FULL);
      oldV1 = await ref(A, vid.V1);
      expect((await rm(A, vid.V1)).body).toEqual({ ok: true });
    });
    it('исчезли связь, заметки, концептуализация, карты и задания V1', async () => {
      expect(await relCount(A, vid.V1)).toBe(0);
      expect(await data(A, vid.V1)).toEqual(EMPTY);
      expect(await clientIds(A)).not.toContain(ID(vid.V1));
      expect((await act(A).get(`/api/therapy/notes/${oldV1}`)).status).toBe(
        404,
      );
    });
    it('V2 у A цел целиком, включая задания', async () => {
      expect(await relCount(A, vid.V2)).toBe(1);
      expect(await data(A, vid.V2)).toEqual(FULL);
      const v2 = (
        await act(A).get(`/api/therapy/notes/${await ref(A, vid.V2)}`)
      ).body;
      expect(v2.notes).toHaveLength(1);
      expect(v2.total).toBe(1);
      expect(await clientIds(A)).toContain(ID(vid.V2));
    });
    it('V3 у B цел целиком', async () => {
      expect(await relCount(B, vid.V3)).toBe(1);
      expect(await data(B, vid.V3)).toEqual(FULL);
    });
  });

  describe('4. A шлёт DELETE на чужого клиента', () => {
    // Сервер отвечает 404 (Т9, как на несуществующего) и ничего не делает.
    it('V3 (виртуальный клиент B) и D (клиент с аккаунтом только у B): 404, у B ничего не тронуто', async () => {
      for (const target of [vid.V3, D]) {
        expect((await rm(A, target)).status).toBe(404);
        expect(await relCount(B, target)).toBe(1);
        expect(await data(B, target)).toEqual(FULL);
        expect(await clientIds(B)).toContain(ID(target));
      }
      expect(await data(A, vid.V2)).toEqual(FULL);
    });
    it('отрицательный id связи A с РЕАЛЬНЫМ клиентом C — no-op: связь и данные на месте', async () => {
      // после повторного join у A к C осталось только старое задание — чистим
      // его, чтобы seed дал ровно FULL, а не два задания
      await prisma.userTask.deleteMany({ where: { userId: C, assignedBy: A } });
      await seed(A, C);
      const rel = await prisma.therapyRelation.findFirst({
        where: { therapistId: A, clientId: C, status: 'active' },
      });
      expect(
        (await act(A).del(`/api/therapy/clients/${-rel!.id}`)).status,
      ).toBe(404);
      expect(await relCount(A, C)).toBe(1);
      expect(await data(A, C)).toEqual(FULL);
    });
  });

  describe('5. Не терапевт', () => {
    it('обычный пользователь и сам клиент получают 404 (кода карточки у них нет), база не меняется', async () => {
      for (const [who, target] of [
        [U, vid.V2],
        [U, C],
        [C, C],
        [E, D],
      ] as const) {
        expect((await rm(who, target)).status).toBe(404);
      }
      expect(await relCount(A, vid.V2)).toBe(1);
      expect(await data(A, vid.V2)).toEqual(FULL);
      expect(await relCount(A, C)).toBe(1);
      expect(await relCount(B, D)).toBe(1);
      expect(await data(B, D)).toEqual(FULL);
    });
  });

  describe('6. Повторный DELETE', () => {
    it('того же виртуального и того же клиента с аккаунтом: первый раз 200, повторно 404 (Т9), не 500', async () => {
      await connect(A, E);
      const v4 = await addVirtual(A, 'V4');
      await seed(A, E);
      await seed(A, v4);
      for (const target of [v4, E]) {
        expect((await rm(A, target)).status).toBe(200);
        // У клиента с аккаунтом задание от A — уже его цель, а не задание A.
        expect(await data(A, target)).toEqual(EMPTY);
        expect((await rm(A, target)).status).toBe(404);
        expect(await relCount(A, target)).toBe(0);
      }
    });
  });

  describe('7. Клиент сам отключается (DELETE /api/therapy/relation от C)', () => {
    // disconnect() завершает все связи, где пользователь — КЛИЕНТ (с 2026-10,
    // аудит T2: связи в роли терапевта он больше не трогает), поэтому C рвёт
    // сразу и A, и B. Записи терапевтов по клиенту остаются, открытые задания
    // обоих — личные цели C (2026-11-05).
    let oldCodes: Record<string, string> = {};
    beforeAll(async () => {
      expect(await data(A, C)).toEqual(FULL); // досеяно в сценарии 4
      expect(await data(B, C)).toEqual(FULL);
      oldCodes = { [String(A)]: await ref(A, C), [String(B)]: await ref(B, C) };
      const res = await act(C).del('/api/therapy/relation');
      expect([res.status, res.body]).toEqual([200, { ok: true }]);
    });

    it('обе связи C (и с A, и с B) завершены с причиной client_left', async () => {
      expect(await relCount(A, C)).toBe(0);
      expect(await relCount(B, C)).toBe(0);
      expect(await endReasons(A, C)).toEqual([
        'client_left',
        'therapist_removed',
      ]);
      expect(await endReasons(B, C)).toEqual(['client_left']);
      expect(await clientIds(A)).not.toContain(ID(C));
      expect(await clientIds(B)).not.toContain(ID(C));
    });
    it('у терапевтов заметки, концептуализация и карты по C остаются, но недоступны через API; задания — цели C', async () => {
      expect(await data(A, C)).toEqual({ ...FULL, tasks: 0 });
      expect(await data(B, C)).toEqual({ ...FULL, tasks: 0 });
      for (const t of [A, B])
        for (const route of ['notes', 'mode-maps', 'client-data'])
          expect(
            (await act(t).get(`/api/therapy/${route}/${oldCodes[String(t)]}`))
              .status,
          ).toBe(404);
    });
    // Было: карты отключённых терапевтов оставались в my-mode-maps — фильтр
    // шёл только по clientId (реестр docs/open/backend.md). Строки карт лежат
    // в базе (выше), но клиенту без связи с автором не отдаются ни списком, ни
    // по id. Отказ терапевта от роли — другое: карты остаются историей
    // (test/therapy-resign.e2e-spec.ts, решение владельца 2026-10-22).
    it('у клиента собственные данные целы, а карт отключённых терапевтов в my-mode-maps нет', async () => {
      // Своё + задание A из сценария 1 + задания A и B, отпущенные сейчас.
      expect(await cOwn()).toEqual({ ...C_OWN, selfTasks: 4, byA: 0, byB: 0 });
      const maps = await act(C).get('/api/therapy/my-mode-maps');
      expect([maps.status, maps.body]).toEqual([200, []]);
      const row = await prisma.modeMap.findFirst({
        where: { therapistId: B, clientId: C },
      });
      const one = await act(C).get(`/api/therapy/my-mode-maps/${row!.id}`);
      expect(one.status).toBe(403);
    });
    it('терапевт, вызвавший тот же DELETE /relation, НЕ теряет виртуального клиента и его данные (аудит 2026-10, T2)', async () => {
      const vf = await addVirtual(F, 'VF');
      await seed(F, vf);
      expect((await act(F).del('/api/therapy/relation')).status).toBe(200);
      expect(await relCount(F, vf)).toBe(1);
      expect(await clientIds(F)).toContain(ID(vf));
      expect(await data(F, vf)).toEqual(FULL);
    });
  });

  describe('POST /api/therapy/clients/add — ручного добавления реального пользователя нет', () => {
    // Аудит 2026-10: роут был заглушкой с вечным 403, а метод сервиса под ним
    // создавал активную связь без согласия клиента. Роут и метод удалены:
    // реальный клиент подключается только по приглашению (invite/join).
    it('терапевт получает 404 (не 403) и связь с пользователем не создаётся', async () => {
      const before = await prisma.therapyRelation.count({
        where: { therapistId: F, clientId: E },
      });
      const res = await act(F).post('/api/therapy/clients/add', {
        clientTelegramId: ID(E),
      });
      expect(res.status).toBe(404);
      expect(
        await prisma.therapyRelation.count({
          where: { therapistId: F, clientId: E },
        }),
      ).toBe(before);
    });
  });

  describe('POST /api/therapy/clients/virtual — предел длины имени (аудит 2026-10-11)', () => {
    // Раньше у `VirtualClientDto.name` было только `@IsString()`: тело до 256 КБ
    // ложилось в `virtualClientName` и приезжало в каждый ответ GET /clients.
    // Шов целиком: настоящий AppModule, глобальный ValidationPipe, сохранение →
    // отображение (read-after-write), а не DTO в отрыве от HTTP.
    const limit = 100; // CLIENT_NAME_MAX; литерал — чтобы тест не повторял константу кода
    const rows = (t: bigint) =>
      prisma.therapyRelation.count({
        where: { therapistId: t, clientId: null },
      });

    it('имя на 101 знак — 400, связь не создаётся и в списке клиентов имени нет', async () => {
      const before = await rows(F);
      const tooLong = 'Д'.repeat(limit + 1);
      const res = await act(F).post('/api/therapy/clients/virtual', {
        name: tooLong,
      });
      expect(res.status).toBe(400);
      expect(await rows(F)).toBe(before);
      const list = await act(F).get('/api/therapy/clients');
      expect(list.body.map((c: { name: string }) => c.name)).not.toContain(
        tooLong,
      );
    });

    it('имя ровно на 100 знаков — 201 и оно есть в списке клиентов', async () => {
      const name = 'Ж'.repeat(limit);
      const res = await act(F).post('/api/therapy/clients/virtual', { name });
      expect(res.status).toBe(201);
      const created = res.body.find((c: { name: string }) => c.name === name);
      expect(created).toBeDefined();
      virtualIds.push(BigInt((await cardIds(prisma, [created]))[0]));
      const list = await act(F).get('/api/therapy/clients');
      expect(list.body.map((c: { name: string }) => c.name)).toContain(name);
    });
  });
});
