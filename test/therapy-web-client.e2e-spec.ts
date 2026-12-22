// e2e (аудит 2026-10, X-1): клиент, вошедший через Google/VK/MAX/почту, живёт
// в диапазоне User.id [1e18, 9e18) — выше Number.MAX_SAFE_INTEGER. Раньше
// `BigInt.prototype.toJSON → Number` и `Number(clientId)` в therapy/pairs
// округляли такой id: терапевт получал «соседний» номер, и каждый следующий
// запрос с ним не проходил assertRelation — терапия и пары не работали ни у
// одного веб-клиента. Юнит-спеки этого не ловили: сервисы получали bigint,
// а округляли контроллер, сериализатор и парсер пути — то есть швы.
//
// Тут весь путь через настоящий AppModule: invite → join → список клиентов
// (id строкой) → запросы с этим id в пути и теле → обратно в БД точно.
import { cardIds } from './e2e-support/card-ids';
import { codeFor } from './e2e-support/card-code';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';

describe('e2e: терапия и пары с веб-клиентом (выдуманный User.id > 2^53)', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const secret = () => process.env.JWT_SECRET as string;

  const THERAPIST = 4_100_000_000_000_001n; // Telegram-подобный id
  const WEB = 1000000000000000123n; // веб-клиент: в Number не помещается
  const WEB_STR = '1000000000000000123';
  const FRIEND = 4_100_000_000_000_002n;
  const NEIGHBOUR = 1000000000000000124n; // соседний id — Number(WEB) их не различает
  let webCode = '';
  const ALL_USER_IDS = [THERAPIST, WEB, FRIEND, NEIGHBOUR];

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, ALL_USER_IDS);
    await prisma.user.create({ data: { id: THERAPIST, role: 'THERAPIST' } });
    await prisma.user.create({ data: { id: WEB, role: 'CLIENT' } });
    await prisma.user.create({ data: { id: FRIEND, role: 'CLIENT' } });
    await prisma.user.create({ data: { id: NEIGHBOUR, role: 'CLIENT' } });
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL_USER_IDS);
    await app.close();
  });

  function agentAs(userId: bigint) {
    const token = signAccessToken(userId, secret());
    const auth = (r: request.Test) => r.set('Authorization', `Bearer ${token}`);
    return {
      get: (url: string) => auth(request(app.getHttpServer()).get(url)),
      post: (url: string, body: object = {}) =>
        auth(request(app.getHttpServer()).post(url)).send(body),
    };
  }

  it('предусловие: число теряет id, строка — нет (иначе тест ничего не доказывает)', () => {
    expect(BigInt(Number(WEB))).not.toBe(WEB);
    expect(BigInt(Number(WEB))).toBe(BigInt(Number(NEIGHBOUR)));
  });

  describe('терапия', () => {
    beforeAll(async () => {
      const invite = await agentAs(THERAPIST).post('/api/therapy/invite');
      expect(invite.status).toBeLessThan(300);
      const join = await agentAs(WEB).post('/api/therapy/join', {
        code: invite.body.code,
      });
      expect(join.status).toBeLessThan(300);
      webCode = await codeFor(prisma, THERAPIST, WEB);
    });

    it('GET /clients отдаёт id веб-клиента ТОЧНОЙ строкой', async () => {
      const res = await agentAs(THERAPIST).get('/api/therapy/clients');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].telegramId).toBeUndefined();
      expect(await cardIds(prisma, res.body)).toEqual([WEB_STR]);
    });

    it('терапевт идёт с этим id в путь: notes GET/POST, client-data — 200, clientId пишется точно', async () => {
      const t = agentAs(THERAPIST);
      const created = await t.post(`/api/therapy/notes/${webCode}`, {
        date: '2026-10-01',
        text: 'веб-клиент: первая сессия',
      });
      expect(created.status).toBeLessThan(300);
      // Т8 (В): номера клиента в ответе нет; в базе он записан точно.
      expect(created.body).not.toHaveProperty('clientId');

      const rows = await prisma.therapistNote.findMany({
        where: { therapistId: THERAPIST },
      });
      expect(rows).toHaveLength(1);
      expect(rows[0].clientId).toBe(WEB);

      const notes = await t.get(`/api/therapy/notes/${webCode}`);
      expect(notes.status).toBe(200);
      expect(notes.body.notes).toHaveLength(1);
      expect(notes.body.total).toBe(1);
      expect(notes.body.notes[0].text).toBe('веб-клиент: первая сессия');

      const data = await t.get(`/api/therapy/client-data/${webCode}`);
      expect(data.status).toBe(200);
    });

    it('соседний (округляющийся в тот же Number) id — не клиент: 404, а не чужая связь', async () => {
      const res = await agentAs(THERAPIST).get(
        `/api/therapy/notes/${NEIGHBOUR.toString()}`,
      );
      expect(res.status).toBe(404);
    });

    it('мусор вместо кода → 404, id длиннее int64 → 404', async () => {
      const t = agentAs(THERAPIST);
      expect((await t.get('/api/therapy/notes/12abc')).status).toBe(404);
      expect(
        (await t.get('/api/therapy/notes/99999999999999999999')).status,
      ).toBe(404);
    });

    it('задача веб-клиенту: clientId строкой в теле → targetUserId точный, клиент видит задачу', async () => {
      const created = await agentAs(THERAPIST).post('/api/therapy/tasks', {
        type: 'custom',
        text: 'дневник схемы',
        clientId: webCode,
      });
      expect(created.status).toBeLessThan(300);
      expect(created.body).not.toHaveProperty('userId'); // Т8 (В)
      expect(created.body.assignedBy).toBe('therapist');

      const mine = await agentAs(WEB).get('/api/therapy/tasks');
      expect(mine.status).toBe(200);
      expect(mine.body).toHaveLength(1);
      expect(mine.body[0].assignedBy).toBe('therapist');
      const row = await prisma.userTask.findFirst({ where: { userId: WEB } });
      expect(row?.assignedBy).toBe(THERAPIST);

      const forClient = await agentAs(THERAPIST).get(
        `/api/therapy/tasks/client/${webCode}`,
      );
      expect(forClient.status).toBe(200);
      expect(forClient.body).toHaveLength(1);
    });

    it('GET /relation: номеров пары нет — у клиента ссылка на чат с терапевтом (Т8 (В))', async () => {
      const asTherapist = await agentAs(THERAPIST).get('/api/therapy/relation');
      expect(JSON.stringify(asTherapist.body)).not.toContain(WEB_STR);
      const asClient = await agentAs(WEB).get('/api/therapy/relation');
      expect(asClient.body).not.toHaveProperty('partnerId');
      // Номер терапевта — из веб-диапазона, Telegram-входа нет: чата нет, ссылки тоже.
      expect(asClient.body.therapistChatUrl).toBeNull();
    });

    // 2026-10-26: клиент видел прошедшую встречу как следующую — ближайшую
    // его экраны считают сами, по дням встреч. Сохранил терапевт → нашёл клиент.
    it('дни встреч, сохранённые терапевтом, клиент получает в GET /relation', async () => {
      const saved = await agentAs(THERAPIST).post(
        `/api/therapy/session-info/${webCode}`,
        { nextSession: '2026-10-17T07:00', meetingDays: [6] },
      );
      expect(saved.status).toBeLessThan(300);
      const asClient = await agentAs(WEB).get('/api/therapy/relation');
      expect(asClient.body).toMatchObject({
        nextSession: '2026-10-17T07:00',
        meetingDays: [6],
      });
      const asTherapist = await agentAs(THERAPIST).get('/api/therapy/relation');
      expect(asTherapist.body.meetingDays).toEqual([]);
    });
  });

  describe('пары друзей', () => {
    it('GET /pair отдаёт точный id веб-партнёра (у друга) и друга (у веб-юзера)', async () => {
      const invite = await agentAs(FRIEND).post('/api/pair/invite');
      expect(invite.status).toBeLessThan(300);
      const join = await agentAs(WEB).post('/api/pair/join', {
        code: invite.body.code,
      });
      expect(join.status).toBeLessThan(300);

      const asFriend = await agentAs(FRIEND).get('/api/pair');
      expect(asFriend.status).toBe(200);
      expect(asFriend.body.partners).toHaveLength(1);
      expect(asFriend.body.partners[0].partnerTelegramId).toBe(WEB_STR);

      const asWeb = await agentAs(WEB).get('/api/pair');
      expect(asWeb.status).toBe(200);
      expect(asWeb.body.partners[0].partnerTelegramId).toBe(Number(FRIEND));
    });
  });
});
