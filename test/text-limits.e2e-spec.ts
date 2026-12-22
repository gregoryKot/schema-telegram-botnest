// Находка аудита 2026-10-11, backend#29: заметка сессии терапевта на 6000
// знаков отвечала 201 и теряла хвост — DTO пропускал 10 000, а контроллер
// резал `.slice(0, 5000)`. Тот же класс жил в трекере (500), дневниках
// (2000/500), практиках (200), картах режимов (120/80/8) и заявке (100/500).
//
// Юнит с прямым вызовом контроллера DTO не исполняет — ValidationPipe там
// нет, поэтому «лимит» проверялся мимо шва. Этот спек идёт через настоящий
// AppModule и настоящий ValidationPipe (build-test-app.ts; на живом Postgres
// гоняется второй раз в джобе `migrations`): ровно на пределе — сохранено
// ЦЕЛИКОМ (читаем обратно), на символ больше — 400, и ничего не записано.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';
import { codeFor } from './e2e-support/card-code';
import {
  BOOKING_CONTACT_MAX,
  BOOKING_MESSAGE_MAX,
  BOOKING_NAME_MAX,
  BOOKING_SOURCE_MAX,
  CUSTOM_MODE_NAME_MAX,
  DAY_NOTE_MAX,
  DIARY_FIELD_MAX,
  MODE_MAP_TITLE_MAX,
  PRACTICE_TEXT_MAX,
  SESSION_NOTE_MAX,
  THERAPIST_REQUEST_CONTACTS_MAX,
  THERAPIST_REQUEST_MESSAGE_MAX,
  THERAPIST_REQUEST_NAME_MAX,
  THERAPIST_REQUEST_QUAL_MAX,
} from '../src/utils/text-limits';
import { TherapistRequestService } from '../src/therapy/therapist-request.service';
import { encrypt } from '../src/utils/crypto';

describe('e2e: лимиты текста — один в DTO, превышение → 400, хвост не теряется', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const T = 4_200_000_000_000_001n; // терапевт
  const C = 4_200_000_000_000_002n; // его клиент
  const U = 4_200_000_000_000_003n; // обычный пользователь
  // Подают заявку «Я психолог»: по одному на каждый случай, потому что
  // у POST /api/therapy/request свой троттлинг (2 в минуту на человека).
  const APPLICANTS = [10n, 11n, 12n, 13n, 14n].map(
    (n) => 4_200_000_000_000_000n + n,
  );
  const ADMIN = 4_200_000_000_000_005n;
  let C_CODE: string; // код карточки клиента у T
  const ALL = [T, C, U, ADMIN, ...APPLICANTS];

  function agentAs(userId: bigint) {
    const token = signAccessToken(userId, process.env.JWT_SECRET as string);
    const auth = (r: request.Test) => r.set('Authorization', `Bearer ${token}`);
    return {
      get: (url: string) => auth(request(app.getHttpServer()).get(url)),
      post: (url: string, body: object = {}) =>
        auth(request(app.getHttpServer()).post(url)).send(body),
      patch: (url: string, body: object = {}) =>
        auth(request(app.getHttpServer()).patch(url)).send(body),
    };
  }

  // Строка длины n, у которой хвост различим: последний символ — «Я».
  const ofLen = (n: number) => 'а'.repeat(n - 1) + 'Я';

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, ALL);
    await prisma.user.create({ data: { id: T, role: 'THERAPIST' } });
    await prisma.user.create({ data: { id: C, role: 'CLIENT' } });
    await prisma.user.create({ data: { id: U } });
    for (const id of APPLICANTS) await prisma.user.create({ data: { id } });
    process.env.ADMIN_ID = ADMIN.toString();
    const invite = await agentAs(T).post('/api/therapy/invite');
    expect(invite.status).toBeLessThan(300);
    const join = await agentAs(C).post('/api/therapy/join', {
      code: invite.body.code,
    });
    expect(join.status).toBeLessThan(300);
    C_CODE = await codeFor(prisma, T, C);
  });

  afterAll(async () => {
    await prisma.therapistRequest.deleteMany({
      where: { userId: { in: ALL } },
    });
    await cleanupOwnershipFixtures(prisma, ALL);
    await app.close();
  });

  describe('заметка терапевта по сессии (POST /api/therapy/notes/:clientId)', () => {
    let url = '';
    beforeAll(() => {
      url = `/api/therapy/notes/${C_CODE}`;
    });

    it('шесть тысяч знаков (раньше резалось до 5000) читаются обратно целиком', async () => {
      const text = ofLen(6000);
      const created = await agentAs(T).post(url, { date: '2026-10-11', text });
      expect(created.status).toBe(201);
      expect(created.body.text).toBe(text);
      const list = await agentAs(T).get(url);
      expect(list.body.notes.map((n: { text: string }) => n.text)).toContain(
        text,
      );
    });

    it('ровно на пределе — сохранено целиком; на символ больше — 400 и записи нет', async () => {
      const atLimit = ofLen(SESSION_NOTE_MAX);
      const ok = await agentAs(T).post(url, {
        date: '2026-10-12',
        text: atLimit,
      });
      expect(ok.status).toBe(201);
      expect(ok.body.text).toHaveLength(SESSION_NOTE_MAX);

      const before = (await agentAs(T).get(url)).body.total;
      const over = await agentAs(T).post(url, {
        date: '2026-10-13',
        text: ofLen(SESSION_NOTE_MAX + 1),
      });
      expect(over.status).toBe(400);
      expect(JSON.stringify(over.body)).toContain('text');
      expect((await agentAs(T).get(url)).body.total).toBe(before);
    });
  });

  describe('заметка к дню в трекере (POST /api/note)', () => {
    it('ровно предел (500) читается обратно целиком', async () => {
      const text = ofLen(DAY_NOTE_MAX);
      const saved = await agentAs(U).post('/api/note', {
        date: '2026-10-11',
        text,
        tags: [],
      });
      expect(saved.status).toBe(201);
      const got = await agentAs(U).get('/api/note?date=2026-10-11');
      expect(got.body.text).toBe(text);
    });

    it('на символ больше предела — 400, прежняя заметка не затёрта', async () => {
      const prev = ofLen(DAY_NOTE_MAX);
      expect(
        (
          await agentAs(U).post('/api/note', {
            date: '2026-10-12',
            text: prev,
            tags: [],
          })
        ).status,
      ).toBe(201);
      const over = await agentAs(U).post('/api/note', {
        date: '2026-10-12',
        text: ofLen(DAY_NOTE_MAX + 1),
        tags: [],
      });
      expect(over.status).toBe(400);
      const got = await agentAs(U).get('/api/note?date=2026-10-12');
      expect(got.body.text).toBe(prev);
    });

    // Хвост волны 2 (#1022): слияние аккаунтов склеивает заметки одного дня
    // (joinDayNotes) и не режет — склейка до 1002 знаков. Её правка проходила
    // бы сервис, но упиралась в @MaxLength(500) DTO.
    it('слитая заметка 900: правка без роста — 201, рост и новая 600 — 400', async () => {
      const merged = ofLen(900);
      await prisma.note.create({
        data: { userId: U, date: '2026-10-13', text: encrypt(merged) ?? '' },
      });
      const edited = 'б' + merged.slice(1);
      const post = (date: string, text: string) =>
        agentAs(U).post('/api/note', { date, text, tags: [] });

      expect((await post('2026-10-13', edited)).status).toBe(201);
      const got = await agentAs(U).get('/api/note?date=2026-10-13');
      expect(got.body.text).toBe(edited);

      expect((await post('2026-10-13', ofLen(901))).status).toBe(400);
      expect((await post('2026-10-14', ofLen(600))).status).toBe(400);
      expect((await post('2026-10-13', ofLen(DAY_NOTE_MAX * 3))).status).toBe(
        400,
      );
      const after = await agentAs(U).get('/api/note?date=2026-10-13');
      expect(after.body.text).toBe(edited);
    });

    // Третье слияние в тот же день: склейка 1500 длиннее прежнего потолка DTO
    // «две заметки» (1002). Правка без роста — 201, рост — 400 от сервиса,
    // новая заметка длиннее 500 — по-прежнему 400.
    it('склейка после третьего слияния (1500): правка без роста — 201, рост — 400', async () => {
      const merged = ofLen(DAY_NOTE_MAX * 3);
      await prisma.note.create({
        data: { userId: U, date: '2026-10-15', text: encrypt(merged) ?? '' },
      });
      const post = (date: string, text: string) =>
        agentAs(U).post('/api/note', { date, text, tags: [] });
      const edited = 'в' + merged.slice(1);

      expect((await post('2026-10-15', edited)).status).toBe(201);
      const got = await agentAs(U).get('/api/note?date=2026-10-15');
      expect(got.body.text).toBe(edited);

      expect((await post('2026-10-15', merged + 'а')).status).toBe(400);
      expect((await post('2026-10-16', ofLen(DAY_NOTE_MAX + 1))).status).toBe(
        400,
      );
      const after = await agentAs(U).get('/api/note?date=2026-10-15');
      expect(after.body.text).toBe(edited);
    });
  });

  describe('дневники (POST /api/diary/*)', () => {
    it('схема: поле на 3000 знаков (раньше 2000) читается целиком; на пределе + 1 — 400', async () => {
      const long = ofLen(3000);
      const ok = await agentAs(U).post('/api/diary/schema', {
        trigger: long,
        thoughts: long,
        emotions: [],
        schemaIds: [],
      });
      expect(ok.status).toBe(201);
      const list = await agentAs(U).get('/api/diary/schema');
      expect(list.body[0].trigger).toBe(long);
      expect(list.body[0].thoughts).toBe(long);

      for (const field of ['trigger', 'thoughts']) {
        const res = await agentAs(U).post('/api/diary/schema', {
          trigger: 'т',
          emotions: [],
          schemaIds: [],
          [field]: ofLen(DIARY_FIELD_MAX + 1),
        });
        expect(res.status).toBe(400);
      }
    });

    it('режим: situation и healthyResponse длиннее 2000 читаются целиком; предел + 1 — 400', async () => {
      const long = ofLen(2500);
      const ok = await agentAs(U).post('/api/diary/mode', {
        modeId: 'vulnerable_child',
        situation: long,
        healthyResponse: long,
      });
      expect(ok.status).toBe(201);
      const list = await agentAs(U).get('/api/diary/mode');
      expect(list.body[0].situation).toBe(long);
      expect(list.body[0].healthyResponse).toBe(long);

      for (const field of ['situation', 'healthyResponse']) {
        const res = await agentAs(U).post('/api/diary/mode', {
          modeId: 'vulnerable_child',
          situation: 'с',
          [field]: ofLen(DIARY_FIELD_MAX + 1),
        });
        expect(res.status).toBe(400);
      }
    });

    it('благодарность: пункт на 700 знаков (раньше 500) читается целиком; предел + 1 — 400', async () => {
      const long = ofLen(700);
      const ok = await agentAs(U).post('/api/diary/gratitude', {
        date: '2026-10-11',
        items: [long, 'короткий'],
      });
      expect(ok.status).toBe(201);
      const list = await agentAs(U).get('/api/diary/gratitude');
      expect(list.body[0].items).toEqual([long, 'короткий']);

      const over = await agentAs(U).post('/api/diary/gratitude', {
        date: '2026-10-12',
        items: [ofLen(DIARY_FIELD_MAX + 1)],
      });
      expect(over.status).toBe(400);
    });
  });

  describe('практика в плане (POST /api/practices)', () => {
    it('ровно 200 — сохранено целиком; 201 — 400', async () => {
      const text = ofLen(PRACTICE_TEXT_MAX);
      const ok = await agentAs(U).post('/api/practices', {
        needId: 'attachment',
        text,
      });
      expect(ok.status).toBe(201);
      const list = await agentAs(U).get('/api/practices?needId=attachment');
      expect(list.body.map((p: { text: string }) => p.text)).toContain(text);
      const over = await agentAs(U).post('/api/practices', {
        needId: 'attachment',
        text: ofLen(PRACTICE_TEXT_MAX + 1),
      });
      expect(over.status).toBe(400);
    });
  });

  describe('карты режимов терапевта', () => {
    let maps = '';
    beforeAll(() => {
      maps = `/api/therapy/mode-maps/${C_CODE}`;
    });

    it('название: ровно предел — сохранено целиком; предел + 1 — 400 (и при создании, и при переименовании)', async () => {
      const title = ofLen(MODE_MAP_TITLE_MAX);
      const ok = await agentAs(T).post(maps, { title, kind: 'personality' });
      expect(ok.status).toBe(201);
      expect(ok.body.title).toBe(title);

      const over = await agentAs(T).post(maps, {
        title: ofLen(MODE_MAP_TITLE_MAX + 1),
      });
      expect(over.status).toBe(400);

      const rename = await agentAs(T).patch(
        `/api/therapy/mode-maps/map/${ok.body.id}`,
        {
          title: ofLen(MODE_MAP_TITLE_MAX + 1),
        },
      );
      expect(rename.status).toBe(400);
    });

    it('свой режим: имя ровно 80 — целиком; 81 — 400; значок длиннее 8 — 400', async () => {
      const name = ofLen(CUSTOM_MODE_NAME_MAX);
      const ok = await agentAs(T).post('/api/therapy/custom-modes', { name });
      expect(ok.status).toBe(201);
      expect(ok.body.name).toBe(name);

      const longName = await agentAs(T).post('/api/therapy/custom-modes', {
        name: ofLen(CUSTOM_MODE_NAME_MAX + 1),
      });
      expect(longName.status).toBe(400);
      const longEmoji = await agentAs(T).post('/api/therapy/custom-modes', {
        name: 'Критик',
        emoji: '🔥'.repeat(9),
      });
      expect(longEmoji.status).toBe(400);
    });
  });

  describe('заявка с сайта (POST /api/booking, публичный)', () => {
    // Согласия обязательны (иначе 400 по ним, а не по длине поля).
    const CONSENT = {
      privacyAccepted: true,
      pdConsentAccepted: true,
      privacyDoc: '/privacy',
      pdConsentDoc: '/booking/consent',
    };
    it.each([
      ['name', BOOKING_NAME_MAX],
      ['contact', BOOKING_CONTACT_MAX],
      ['message', BOOKING_MESSAGE_MAX],
      ['source', BOOKING_SOURCE_MAX],
    ])(
      '%s длиннее %i — 400, а не 200 с урезанной карточкой админу',
      async (field, max) => {
        const res = await request(app.getHttpServer())
          .post('/api/booking')
          .send({
            name: 'Имя',
            contact: '@c',
            ...CONSENT,
            [field]: ofLen(max + 1),
          });
        expect(res.status).toBe(400);
      },
    );
  });

  // Лимиты сервиса (100/500/200/1000) и DTO (200/1000/300/2000) разошлись:
  // квалификация на 700 знаков проходила DTO и падала в сервисе английским
  // «Invalid qualification». Теперь длину держит только DTO, а сервис её не
  // проверяет, — граница предела обязана быть 201, а не 400 из сервиса.
  describe('заявка «Я психолог» (POST /api/therapy/request)', () => {
    const FIELDS = [
      ['fullName', THERAPIST_REQUEST_NAME_MAX],
      ['qualification', THERAPIST_REQUEST_QUAL_MAX],
      ['contacts', THERAPIST_REQUEST_CONTACTS_MAX],
      ['message', THERAPIST_REQUEST_MESSAGE_MAX],
    ] as const;
    const url = '/api/therapy/request';
    const body = (over: Record<string, string> = {}) => ({
      fullName: 'Имя Фамилия',
      qualification: 'МИСТ',
      contacts: '@c',
      ...over,
    });

    FIELDS.forEach(([field, max], i) => {
      it(`${field} на символ длиннее предела ${max} — 400, заявки нет`, async () => {
        const who = APPLICANTS[i];
        const res = await agentAs(who).post(
          url,
          body({ [field]: ofLen(max + 1) }),
        );
        expect(res.status).toBe(400);
        // Отказ обязан прийти от ValidationPipe (массив сообщений
        // class-validator с пределом), а не из сервиса: сервис отвечает
        // строкой 'Invalid …' / 'Message too long'. Только так тест краснеет,
        // если длину снова начнут резать в сервисе.
        expect(res.body.message).toEqual(
          expect.arrayContaining([
            expect.stringContaining(
              `${field} must be shorter than or equal to ${max}`,
            ),
          ]),
        );
        expect(
          await prisma.therapistRequest.count({ where: { userId: who } }),
        ).toBe(0);
      });
    });

    // Класс «DTO шире сервиса» этот кейс не ловит: прежние пределы сервиса
    // равны новым. Его держит проверка источника отказа выше (ValidationPipe,
    // а не сервис); здесь — что граница не режется молча и доезжает до админа.
    it('все четыре поля ровно на пределе — 201, и админ видит их целиком', async () => {
      const who = APPLICANTS[4];
      const sent = Object.fromEntries(
        FIELDS.map(([f, max]) => [f, ofLen(max)]),
      );
      const res = await agentAs(who).post(url, sent);
      expect(res.status).toBe(201);
      const pending = await app
        .get(TherapistRequestService)
        .listPending(Number(ADMIN));
      const mine = pending.find((r) => r.userId === who);
      expect(mine).toMatchObject(sent);
    });
  });
});
