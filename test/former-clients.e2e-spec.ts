// e2e: «бывшие клиенты» терапевта (аудит 2026-11-29, Т4; src/therapy/former-clients.ts).
// Клиент отключился сам — записи терапевта о нём остаются и открываются ТОЛЬКО
// на чтение (GET /api/therapy/former-clients/**); данных самого клиента там
// нет. Чужой терапевт, активный клиент и клиент, которого убрал терапевт, — 404.
// Гоняется на фейковой Prisma и на живом Postgres (каскад удаления — только там).
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import { AccountService } from '../src/bot/account.service';
import { cardIds } from './e2e-support/card-ids';
import { codeFor } from './e2e-support/card-code';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';

const [T, S, C1, C2, C3] = [1n, 2n, 3n, 4n, 5n].map(
  (n) => 4_900_000_000_000n + n,
);
const ALL = [T, S, C1, C2, C3];
const itOnRealDb = process.env.E2E_REAL_DB === '1' ? it : it.skip;
jest.setTimeout(60_000);

describe('e2e: бывшие клиенты терапевта — только чтение его записей', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];
  let mapId: number;
  const code: Record<string, string> = {}; // коды карточек T: C1..C3

  const act = (userId: bigint) => {
    const token = signAccessToken(userId, process.env.JWT_SECRET as string);
    const send = (r: request.Test) => r.set('Authorization', `Bearer ${token}`);
    const http = () => request(app.getHttpServer());
    return {
      get: (u: string) => send(http().get(u)),
      post: (u: string, b: object = {}) => send(http().post(u)).send(b),
      del: (u: string) => send(http().delete(u)),
    };
  };
  const connect = async (client: bigint) => {
    const inv = await act(T).post('/api/therapy/invite');
    const join = await act(client).post('/api/therapy/join', {
      code: inv.body.code,
    });
    expect(join.body).toEqual({ ok: true });
  };
  const former = (who: bigint, sub = '') =>
    act(who).get(`/api/therapy/former-clients${sub}`);
  const listed = async (who: bigint) =>
    cardIds(prisma, (await former(who)).body.clients as { urlCode: string }[]);

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, ALL);
    for (const id of [T, S])
      await prisma.user.create({
        data: { id, role: 'THERAPIST', firstName: 'Терапевт' },
      });
    const cadence = { notifyFrequency: 0, notifyAdaptiveLevel: 0 };
    for (const id of [C1, C2, C3])
      await prisma.user.create({
        data: { id, role: 'CLIENT', firstName: 'Клиент', ...cadence },
      });
    for (const c of [C1, C2, C3]) await connect(c);
    for (const c of [C1, C2, C3]) code[String(c)] = await codeFor(prisma, T, c);
    // Записи терапевта о C1: заметка сессии, пункт плана, карта режимов.
    expect(
      (
        await act(T).post(`/api/therapy/notes/${code[String(C1)]}`, {
          date: '2026-11-01',
          text: 'Разобрали Карающего Критика',
        })
      ).status,
    ).toBeLessThan(300);
    expect(
      (
        await act(T).post('/api/therapy/plan', {
          rubric: 'cognitive',
          text: 'Дневник режимов',
          clientIds: [code[String(C1)]],
        })
      ).status,
    ).toBeLessThan(300);
    const map = await act(T).post(
      `/api/therapy/mode-maps/${code[String(C1)]}`,
      {
        title: 'Карта C1',
      },
    );
    mapId = map.body.id as number;
    expect(mapId).toBeGreaterThan(0);
    // C1 уходит сам, C2 терапевт убирает.
    expect((await act(C1).del('/api/therapy/relation')).status).toBe(200);
    expect(
      (await act(T).del(`/api/therapy/clients/${code[String(C2)]}`)).status,
    ).toBe(200);
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL);
    await app.close();
  });

  it('список: только ушедший сам; убранный терапевтом и активный не попадают', async () => {
    const r = await former(T);
    expect(r.status).toBe(200);
    expect(r.body.clients).toHaveLength(1);
    expect(await cardIds(prisma, r.body.clients)).toEqual([String(C1)]);
    expect(r.body.clients[0]).toMatchObject({ name: 'Клиент' });
    expect(typeof r.body.clients[0].endedAt).toBe('string');
    expect(Object.keys(r.body.clients[0]).sort()).toEqual([
      'clientAlias',
      'endedAt',
      'name',
      'urlCode',
    ]);
  });

  it('каждая ручка чтения доступна своему терапевту (не 401/403/500)', async () => {
    const base = `/api/therapy/former-clients/${code[String(C1)]}`;
    const rs = [
      await act(T).get(`/api/therapy/former-clients/${code[String(C1)]}/notes`),
      await act(T).get(
        `/api/therapy/former-clients/${code[String(C1)]}/notes/work`,
      ),
      await act(T).get(
        `/api/therapy/former-clients/${code[String(C1)]}/notes/plan-work`,
      ),
      await act(T).get(
        `/api/therapy/former-clients/${code[String(C1)]}/notes/one/999999`,
      ),
      await act(T).get(
        `/api/therapy/former-clients/${code[String(C1)]}/conceptualization`,
      ),
      await act(T).get(
        `/api/therapy/former-clients/${code[String(C1)]}/mode-maps`,
      ),
      await act(T).get(
        `/api/therapy/former-clients/${code[String(C1)]}/mode-maps/${mapId}`,
      ),
      await act(T).get(`/api/therapy/former-clients/${code[String(C1)]}/plan`),
      await act(T).get(`/api/therapy/former-clients/${code[String(C1)]}/path`),
    ];
    for (const r of rs) expect([200, 404]).toContain(r.status);
    expect(base).toContain(code[String(C1)]);
  });

  it('свои записи о бывшем клиенте читаются: заметки, план, карты', async () => {
    const notes = await former(T, `/${code[String(C1)]}/notes`);
    expect(notes.status).toBe(200);
    expect(JSON.stringify(notes.body)).toContain('Карающего Критика');
    const plan = await former(T, `/${code[String(C1)]}/plan`);
    expect(plan.status).toBe(200);
    expect(JSON.stringify(plan.body)).toContain('Дневник режимов');
    const maps = await former(T, `/${code[String(C1)]}/mode-maps`);
    expect(maps.body.map((m: { id: number }) => m.id)).toContain(mapId);
    expect(
      (await former(T, `/${code[String(C1)]}/mode-maps/${mapId}`)).status,
    ).toBe(200);
    for (const sub of ['/notes/work', '/conceptualization', '/path'])
      expect((await former(T, `/${code[String(C1)]}${sub}`)).status).toBe(200);
  });

  it('данные самого клиента не отдаются: прежние ручки — 404, под former-clients их нет', async () => {
    for (const p of [
      `/api/therapy/client-data/${code[String(C1)]}`,
      `/api/therapy/client/${code[String(C1)]}/diary`,
      `/api/therapy/client-history/${code[String(C1)]}`,
    ])
      expect((await act(T).get(p)).status).toBe(404);
    for (const sub of ['/diary', '/client-data', '/history', '/tasks'])
      expect((await former(T, `/${code[String(C1)]}${sub}`)).status).toBe(404);
  });

  it('чужой терапевт, активный и убранный клиенты — 404; список чужого пуст', async () => {
    expect((await former(S, `/${code[String(C1)]}/notes`)).status).toBe(404);
    expect(
      (await former(S, `/${code[String(C1)]}/mode-maps/${mapId}`)).status,
    ).toBe(404);
    expect(await listed(S)).toEqual([]);
    for (const c of [C2, C3])
      expect((await former(T, `/${code[String(c)]}/notes`)).status).toBe(404);
    expect(
      (await former(T, `/${code[String(C1)]}/mode-maps/999999`)).status,
    ).toBe(404);
  });

  it('уведомление об уходе — только терапевту уходящего, не при удалении клиента терапевтом', async () => {
    const sent = (await prisma.scheduledNotification.findMany({
      where: { userId: T, type: 'client_left' },
    })) as { payload: unknown }[];
    expect(sent).toHaveLength(1);
    expect(JSON.stringify(sent[0].payload ?? '')).not.toContain('Клиент');
  });

  it('клиент подключился снова — он уже не «бывший», записи на месте', async () => {
    await connect(C1);
    expect(await listed(T)).toEqual([]);
    expect((await former(T, `/${code[String(C1)]}/notes`)).status).toBe(404);
    const notes = await act(T).get(
      `/api/therapy/notes/${await codeFor(prisma, T, C1)}`,
    );
    expect(JSON.stringify(notes.body)).toContain('Карающего Критика');
    // Снова ушёл — снова в списке.
    await act(C1).del('/api/therapy/relation');
    expect(await listed(T)).toEqual([String(Number(C1))]);
  });

  itOnRealDb(
    'клиент удалил аккаунт — исчезает из списка вместе с записями',
    async () => {
      await app.get(AccountService).deleteAllUserData(C1);
      expect(await listed(T)).toEqual([]);
      expect(
        await prisma.therapistNote.count({ where: { clientId: C1 } }),
      ).toBe(0);
    },
  );
});
