// D-9 (аудит 2026-10): Booking.meetingUrl и ClientMeeting.meetingUrl лежат в БД
// зашифрованными — Zoom-ссылка несёт `?pwd=`, по ней входят в комнату клиента.
// Проверяем связку запись → чтение (CLAUDE.md «read-after-write»): что реально
// уходит в БД, и что на каждом читателе (создание встречи, админский список,
// DM владельцу) получает рабочую ссылку, а анонимные (проекция по токену,
// .ics) не получают её вовсе.
//
// crypto.ts читает ENCRYPTION_KEY на загрузке, поэтому модули подгружаются
// через resetModules+require ПОСЛЕ установки ключа (как в волнах дошифровки) —
// иначе encrypt() был бы identity и тест ничего не доказывал.
import type { ConfigService } from '@nestjs/config';
import { withAdvisoryTx } from '../test-support/fake-advisory-tx';

const ZOOM = 'https://us02web.zoom.us/j/123456789?pwd=SECRETPWD';

/* eslint-disable @typescript-eslint/no-require-imports */
let cryptoMod: typeof import('../utils/crypto');
let MeetingService: typeof import('./meeting.service').MeetingService;
let BookingNotifyService: typeof import('./booking-notify.service').BookingNotifyService;
let queries: typeof import('./booking.queries');
let ics: typeof import('./booking-ics');
let BOOKING_SCHEMA: typeof import('./booking.schema').BOOKING_SCHEMA;

beforeAll(() => {
  process.env.ENCRYPTION_KEY = 'cd'.repeat(32);
  process.env.NODE_ENV = 'test';
  jest.resetModules();
  cryptoMod = require('../utils/crypto');
  MeetingService = require('./meeting.service').MeetingService;
  BookingNotifyService =
    require('./booking-notify.service').BookingNotifyService;
  queries = require('./booking.queries');
  ics = require('./booking-ics');
  BOOKING_SCHEMA = require('./booking.schema').BOOKING_SCHEMA;
});
/* eslint-enable @typescript-eslint/no-require-imports */

const TARGET = {
  id: 1,
  startsAt: new Date('2026-07-13T17:00:00Z'),
  durationMin: 50,
  type: 'SESSION_50' as const,
  clientName: 'Мария',
  clientContact: '@maria',
};

function meetingService(env: Record<string, string> = {}) {
  const store = new Map<string, Record<string, unknown>>();
  const prisma = {
    clientMeeting: {
      findUnique: jest.fn(({ where }: { where: { clientKey: string } }) =>
        Promise.resolve(store.get(where.clientKey) ?? null),
      ),
      // поиск по HMAC-ключам контакта (client-meeting-lookup.ts)
      findMany: jest.fn(
        ({ where }: { where: { clientKey: { in: string[] } } }) =>
          Promise.resolve(
            where.clientKey.in.map((k) => store.get(k)).filter(Boolean),
          ),
      ),
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        store.set(data.clientKey as string, { ...data });
        return Promise.resolve(data);
      }),
      update: jest.fn(
        ({
          where,
          data,
        }: {
          where: { clientKey: string };
          data: Record<string, unknown>;
        }) => {
          Object.assign(store.get(where.clientKey)!, data);
          return Promise.resolve(data);
        },
      ),
    },
  };
  const config = { get: (k: string) => env[k] } as unknown as ConfigService;
  return {
    service: new MeetingService(withAdvisoryTx(prisma) as never, config),
    prisma,
    store,
  };
}

const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
  jest.restoreAllMocks();
});

describe('MeetingService: ClientMeeting.meetingUrl зашифрован', () => {
  it('новая встреча: в БД шифротекст, клиенту возвращается рабочая ссылка', async () => {
    const { service, store } = meetingService();
    const { url } = await service.createMeeting(TARGET);

    expect(url).toMatch(/^https:\/\/meet\.jit\.si\//);
    const stored = [...store.values()][0].meetingUrl as string;
    expect(stored).not.toContain('meet.jit.si');
    expect(cryptoMod.decrypt(stored)).toBe(url);
  });

  it('повторная сессия: ссылка читается из зашифрованной строки и совпадает', async () => {
    const { service, store } = meetingService();
    const { url: first } = await service.createMeeting(TARGET);
    expect([...store.values()][0].meetingUrl).not.toBe(first);

    expect((await service.createMeeting(TARGET)).url).toBe(first);
  });

  it('старая строка с открытой ссылкой (до волны 3) читается как есть', async () => {
    const { service, store } = meetingService();
    await service.createMeeting(TARGET);
    const row = [...store.values()][0];
    row.meetingUrl = ZOOM; // legacy plaintext
    row.zoomMeetingId = '123456789';

    expect((await service.createMeeting(TARGET)).url).toBe(ZOOM);
  });

  it('апгрейд Jitsi → Zoom находит Jitsi в ЗАШИФРОВАННОЙ строке и пишет новую ссылку зашифрованной', async () => {
    const { service, store } = meetingService();
    await service.createMeeting(TARGET); // Jitsi, без Zoom-конфига
    const key = [...store.keys()][0];
    const zoomOn = meetingService({
      ZOOM_ACCOUNT_ID: 'a',
      ZOOM_CLIENT_ID: 'b',
      ZOOM_CLIENT_SECRET: 'c',
    });
    zoomOn.store.set(key, store.get(key)!); // та же строка в БД
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ access_token: 't' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ join_url: ZOOM, id: 123456789 }),
      });

    expect((await zoomOn.service.createMeeting(TARGET)).url).toBe(ZOOM);
    const stored = zoomOn.store.get(key)!.meetingUrl as string;
    expect(stored).not.toContain('pwd=');
    expect(cryptoMod.decrypt(stored)).toBe(ZOOM);
  });
});

describe('Booking.meetingUrl: запись и каждый читатель', () => {
  function encryptedBookingRow(overrides: Record<string, unknown> = {}) {
    return {
      id: 5,
      status: 'CONFIRMED',
      type: 'SESSION_50',
      startsAt: new Date('2026-07-13T17:00:00Z'),
      durationMin: 50,
      cancelToken: 'tok',
      clientName: cryptoMod.encrypt('Мария'),
      clientContact: cryptoMod.encrypt('@maria'),
      message: null,
      meetingUrl: cryptoMod.encrypt(ZOOM),
      ...overrides,
    };
  }

  it('BOOKING_SCHEMA шифрует meetingUrl', () => {
    expect(BOOKING_SCHEMA.strings).toContain('meetingUrl');
  });

  it('onConfirmed пишет в БД зашифрованную ссылку, а календарь и админ получают рабочую', async () => {
    const prisma = {
      booking: {
        update: jest.fn(() => Promise.resolve({})),
        updateMany: jest.fn(() => Promise.resolve({ count: 1 })),
        findUnique: jest.fn(() => Promise.resolve({ status: 'CONFIRMED' })),
      },
    };
    const calDav = {
      enabled: true,
      pushEvent: jest.fn(() => Promise.resolve('uid-1')),
    };
    const meeting = {
      createMeeting: jest.fn(() =>
        Promise.resolve({ url: ZOOM, replaced: false }),
      ),
    };
    const telegram = { notifyAdmin: jest.fn(() => Promise.resolve(true)) };
    const email = { sendAdminNotification: jest.fn(() => Promise.resolve()) };
    const svc = new BookingNotifyService(
      prisma as never,
      telegram as never,
      calDav as never,
      meeting as never,
      email as never,
      { claimRun: jest.fn() } as never,
    );

    await svc.onConfirmed({
      id: 5,
      startsAt: new Date('2026-07-13T17:00:00Z'),
      durationMin: 50,
      type: 'SESSION_50',
      clientName: 'Мария',
      clientContact: '@maria',
      message: null,
      meetingUrl: null,
      cancelToken: 'tok',
    });

    const saved = (
      prisma.booking.update.mock.calls[0] as unknown as [
        { data: { meetingUrl: string } },
      ]
    )[0].data.meetingUrl;
    expect(saved).not.toContain('pwd=');
    expect(cryptoMod.decrypt(saved)).toBe(ZOOM);
    // В iCloud ссылка на комнату не уходит: событие владельца обезличено.
    expect(JSON.stringify(calDav.pushEvent.mock.calls[0])).not.toContain(ZOOM);
    expect(telegram.notifyAdmin.mock.calls[0][0]).toContain(ZOOM);
  });

  // Аудит 2026-10 (утечка ссылки на встречу): cancel-токен получает любой, кто
  // вызвал анонимную запись с чужим контактом, поэтому ни проекция по токену,
  // ни .ics ссылку не отдают — ни открытой, ни шифротекстом.
  it('публичная проекция по cancel-токену ссылку на встречу не отдаёт', async () => {
    const row = encryptedBookingRow();
    const prisma = {
      booking: { findUnique: jest.fn(() => Promise.resolve(row)) },
    };
    const view = await queries.getPublicBookingByToken(prisma as never, 'tok');
    expect(view).not.toHaveProperty('meetingUrl');
    expect(JSON.stringify(view)).not.toContain('SECRETPWD');
    expect(JSON.stringify(view)).not.toContain(row.meetingUrl);
  });

  it('.ics для клиента не несёт ссылку на встречу — ни открытой, ни шифротекстом', async () => {
    const row = encryptedBookingRow();
    const prisma = {
      booking: { findUnique: jest.fn(() => Promise.resolve(row)) },
    };
    const text = await ics.buildBookingIcsText(
      prisma as never,
      'tok',
      'https://schemehappens.ru',
    );
    expect(text).not.toContain('SECRETPWD');
    expect(text).not.toContain('zoom.us');
    expect(text).not.toContain(row.meetingUrl);
  });

  it('админский список и getBookingById расшифровывают meetingUrl', async () => {
    const prisma = {
      booking: {
        findMany: jest.fn(() => Promise.resolve([encryptedBookingRow()])),
        findUnique: jest.fn(() => Promise.resolve(encryptedBookingRow())),
      },
    };
    const [listed] = await queries.listBookings(
      prisma as never,
      BOOKING_SCHEMA,
      'all',
    );
    expect(listed.meetingUrl).toBe(ZOOM);
    const one = await queries.getBookingById(
      prisma as never,
      BOOKING_SCHEMA,
      5,
    );
    expect(one.meetingUrl).toBe(ZOOM);
  });

  it('старая строка с открытой ссылкой читается админом как есть (до дошифровки)', async () => {
    const prisma = {
      booking: {
        findUnique: jest.fn(() =>
          Promise.resolve(encryptedBookingRow({ meetingUrl: ZOOM })),
        ),
      },
    };
    const one = await queries.getBookingById(
      prisma as never,
      BOOKING_SCHEMA,
      5,
    );
    expect(one.meetingUrl).toBe(ZOOM);
  });
});
