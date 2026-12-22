// e2e: клиент в therapy-API адресуется кодом карточки (urlCode) вместо id — у вошедших
// через Telegram это Telegram ID (Т8, src/therapy/client-ref.guard.ts). Чужой терапевт по
// коду получает 404, как по выдуманному; числовой id снят: в пути 404, в теле 400. Фейк и Postgres.
import { INestApplication } from '@nestjs/common';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { cardOf } from './e2e-support/card-ids';
import { agentAs } from './e2e-support/agent';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';

const [T, S, C] = [1n, 2n, 3n].map((n) => 4_810_000_000_000n + n);
const ALL = [T, S, C];
jest.setTimeout(60_000);

type Card = { urlCode: string; offline: boolean; name: string };

describe('e2e: код карточки вместо id клиента в therapy-API', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];
  let code: string;
  let offline: Card;
  const as = (id: bigint) => agentAs(app, id);

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, ALL);
    for (const id of [T, S])
      await prisma.user.create({ data: { id, role: 'THERAPIST' } });
    await prisma.user.create({
      data: { id: C, role: 'CLIENT', firstName: 'Клиент' },
    });
    const inv = await as(T).post('/api/therapy/invite');
    const join = await as(C).post('/api/therapy/join', { code: inv.body.code });
    expect(join.body).toEqual({ ok: true });
    await as(T).post('/api/therapy/clients/virtual', { name: 'Офлайн' });
    const cards = (await as(T).get('/api/therapy/clients')).body as Card[];
    expect(JSON.stringify(cards)).not.toMatch(/telegramId/);
    code = (await cardOf(prisma, cards, C))!.urlCode;
    offline = cards.find((c) => c.name === 'Офлайн')!;
    expect(code).toMatch(/^[a-hjkmnp-s]{8}$/);
    expect(offline.offline).toBe(true);
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL);
    await app.close();
  });

  it('числовой id снят: в пути — 404, в теле — 400; по коду данные отдаются', async () => {
    const byCode = await as(T).get(`/api/therapy/client-data/${code}`);
    expect(byCode.status).toBe(200);
    expect((await as(T).get(`/api/therapy/client-data/${C}`)).status).toBe(404);
    const task = await as(T).post('/api/therapy/tasks', {
      type: 'custom',
      text: 'Задание по id',
      clientId: String(C),
    });
    expect(task.status).toBe(400);
    const plan = await as(T).post('/api/therapy/plan', {
      rubric: 'between',
      text: 'пункт по id',
      clientIds: [String(C)],
    });
    expect(plan.status).toBe(400);
  });

  it('записано по коду — читается по коду: заметка и задание (тело clientId)', async () => {
    const note = await as(T).post(`/api/therapy/notes/${code}`, {
      date: '2026-12-01',
      text: 'Заметка по коду карточки',
    });
    expect(note.status).toBeLessThan(300);
    const notes = await as(T).get(`/api/therapy/notes/${code}`);
    expect(JSON.stringify(notes.body)).toContain('Заметка по коду карточки');

    const task = await as(T).post('/api/therapy/tasks', {
      type: 'custom',
      text: 'Задание по коду',
      clientId: code,
    });
    expect(task.status).toBeLessThan(300);
    const tasks = await as(T).get(`/api/therapy/tasks/client/${code}`);
    expect(JSON.stringify(tasks.body)).toContain('Задание по коду');
  });

  it('Т8 (В): записи карточки — без номеров терапевта и клиента', async () => {
    const t = as(T);
    const writes = [
      await t.post(`/api/therapy/conceptualization/${code}`, {
        schemaIds: ['abandonment'],
      }),
      await t.post(`/api/therapy/mode-maps/${code}`, { title: 'карта' }),
      await t.post('/api/therapy/plan', {
        rubric: 'between',
        text: 'пункт',
        clientIds: [code],
      }),
      await t.post(`/api/therapy/path/${code}`, {
        startDate: '2026-11-02',
        templateId: null,
        phases: [
          { name: 'Оценка', goal: null, weeks: 4, templatePhaseId: null },
        ],
      }),
    ];
    await as(C).post('/api/schema-notes', {
      schemaId: 'abandonment',
      triggers: 'заметка клиента',
    });
    await as(C).post('/api/mode-notes', {
      modeId: 'vulnerable_child',
      triggers: 'заметка клиента',
    });
    const notes = await t.get(`/api/therapy/notes/${code}`);
    const clientNotes = [
      await t.get(`/api/therapy/client/${code}/schema-notes`),
      await t.get(`/api/therapy/client/${code}/mode-notes`),
    ];
    for (const r of clientNotes) expect(r.body).toHaveLength(1);
    const reads = [
      ...clientNotes,
      notes,
      await t.get(`/api/therapy/notes/${code}/one/${notes.body.notes[0].id}`),
      await t.get(`/api/therapy/conceptualization/${code}`),
      await t.get(`/api/therapy/mode-maps/map/${writes[1].body.id}`),
      await t.get(`/api/therapy/plan/${code}`),
      await t.get(`/api/therapy/path/${code}`),
    ];
    for (const r of [...writes, ...reads]) {
      expect(r.status).toBeLessThan(300);
      expect(JSON.stringify(r.body)).not.toMatch(new RegExp(`${C}|${T}`));
    }
  });

  it('Т8 (В): списки терапевта отдают коды карточек, без номеров собеседника', async () => {
    const t = as(T);
    const lists = [
      await t.get('/api/therapy/clients'),
      await t.get('/api/therapy/former-clients'),
      await t.get('/api/therapy/card-claims'),
      await t.get('/api/therapy/concept-index'),
      await t.get(
        `/api/therapy/guide-marks?address=${encodeURIComponent('mode:vulnerable_child/experiential')}`,
      ),
    ];
    for (const r of lists) {
      expect(r.status).toBe(200);
      const json = JSON.stringify(r.body);
      expect(json).not.toMatch(/"(telegramId|clientIds|clientId)"/);
      expect(json).not.toContain(String(C));
    }
  });

  it('офлайн-карточка открывается по своему коду', async () => {
    const plan = await as(T).get(`/api/therapy/plan/${offline.urlCode}`);
    expect(plan.status).toBe(200);
  });

  it('чужой терапевт и выдуманный код — 404 на чтении и записи', async () => {
    const rs = [
      await as(S).get(`/api/therapy/client-data/${code}`),
      await as(S).get(`/api/therapy/notes/${code}`),
      await as(S).post(`/api/therapy/notes/${code}`, {
        date: '2026-12-01',
        text: 'чужая заметка',
      }),
      await as(S).post('/api/therapy/tasks', {
        type: 'custom',
        text: 'чужое задание',
        clientId: code,
      }),
      await as(S).get(`/api/therapy/plan/${offline.urlCode}`),
      await as(S).post('/api/therapy/plan', {
        rubric: 'between',
        text: 'чужой пункт',
        clientIds: [code],
      }),
      await as(T).get('/api/therapy/client-data/aaaaaaaa'),
    ];
    expect(rs.map((r) => r.status)).toEqual([
      404, 404, 404, 404, 404, 404, 404,
    ]);
  });

  it('клиент ушёл сам: код ведёт в «бывших», а не в активные ручки', async () => {
    expect((await as(C).delete('/api/therapy/relation')).status).toBe(200);
    expect((await as(T).get(`/api/therapy/client-data/${code}`)).status).toBe(
      404,
    );
    const notes = await as(T).get(`/api/therapy/former-clients/${code}/notes`);
    expect(notes.status).toBe(200);
    expect(JSON.stringify(notes.body)).toContain('Заметка по коду карточки');
    expect(
      (await as(S).get(`/api/therapy/former-clients/${code}/notes`)).status,
    ).toBe(404);
  });
});
