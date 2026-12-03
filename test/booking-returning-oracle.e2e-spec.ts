// security#19 (глобальный аудит 2026-10-11): публичная ручка записи не должна
// подтверждать, что контакт — клиент. `POST /api/booking/book` с returning=true
// отвечал 400 CLIENT_NOT_FOUND (контакта нет в ClientMeeting) или 200 (есть) —
// анонимный оракул «этот человек ходит к психологу», заодно занимавший слот.
//
// Только живой Postgres (CI-джоба `migrations`): запись берёт advisory-lock
// через $executeRaw, а ClientMeeting ищется по clientKey — это свойства БД,
// фейковая Prisma их не воспроизводит (правило №18). Предоплаты нет (решение
// 2026-12-03): платная бронь сразу CONFIRMED, пометка идёт в «Запись
// подтверждена». ADMIN_ID нужен, чтобы уведомление дошло до (фейкового) бота.
process.env.ADMIN_ID = '424242';

import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { clientKey } from '../src/booking/client-key';
import { RETURNING_NOT_FOUND_NOTE } from '../src/booking/booking-admin-note';
import { TELEGRAF_BOT } from '../src/telegram/telegram.constants';
import {
  closeSlots,
  openSlot,
  resetBookingThrottle,
  slotAt,
} from './e2e-support/booking-slots';
import { buildRealDbTestApp } from './e2e-support/build-real-db-test-app';

const CLIENT = 'oracle-client@example.com'; // есть в ClientMeeting
const CLIENT_SPELLING = ' Oracle-Client@Example.com '; // другое написание того же контакта
const STRANGER = 'oracle-stranger@example.com'; // в ClientMeeting нет
const SLOT_CLIENT = slotAt(25, 10);
const SLOT_STRANGER = slotAt(25, 12);

const body = (contact: string, startsAt: Date) => ({
  startsAt: startsAt.toISOString(),
  durationMin: 50,
  type: 'SESSION_50',
  clientName: 'Проверка оракула',
  clientContact: contact,
  acceptedOffer: true,
  pdConsentAccepted: true,
  pdConsentDoc: '/booking/consent',
  returning: true,
});

describe('e2e: returning=true не отличает клиента от не-клиента (security#19)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminDms: () => string[];

  const cleanup = async () => {
    await prisma.booking.deleteMany({
      where: { startsAt: { in: [SLOT_CLIENT, SLOT_STRANGER] } },
    });
    await prisma.clientMeeting.deleteMany({
      where: { clientKey: { in: [clientKey(CLIENT), clientKey(STRANGER)] } },
    });
    await closeSlots(prisma, [SLOT_CLIENT, SLOT_STRANGER]);
    // Троттл записи (6/ч на IP) живёт в Postgres и переживает прогон.
    await prisma.throttleHit.deleteMany({});
  };

  beforeAll(async () => {
    ({ app, prisma } = await buildRealDbTestApp());
    await resetBookingThrottle(prisma);
    await cleanup();
    await openSlot(prisma, SLOT_CLIENT, 50);
    await openSlot(prisma, SLOT_STRANGER, 50);
    await prisma.clientMeeting.create({
      data: {
        clientKey: clientKey(CLIENT),
        meetingUrl: 'https://meet.jit.si/oracle-e2e',
        zoomMeetingId: null,
      },
    });
    const bot = app.get(TELEGRAF_BOT);
    bot.telegram.sendMessage.mockClear();
    adminDms = () =>
      bot.telegram.sendMessage.mock.calls.map((c: unknown[]) => String(c[1]));
  });

  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('клиент и не-клиент получают одинаковый ответ; бронь создана в обоих случаях', async () => {
    const asClient = await request(app.getHttpServer())
      .post('/api/booking/book')
      .send(body(CLIENT_SPELLING, SLOT_CLIENT));
    const asStranger = await request(app.getHttpServer())
      .post('/api/booking/book')
      .send(body(STRANGER, SLOT_STRANGER));

    // Один и тот же статус и одна и та же форма тела.
    expect(asClient.status).toBe(200);
    expect(asStranger.status).toBe(200);
    expect(Object.keys(asStranger.body).sort()).toEqual(
      Object.keys(asClient.body).sort(),
    );
    for (const res of [asClient, asStranger]) {
      expect(res.body.status).toBe('CONFIRMED');
      expect(res.body.paymentUrl).toBeNull();
      expect(res.body).not.toHaveProperty('meetingUrl');
    }
    expect(JSON.stringify(asStranger.body)).not.toContain('CLIENT_NOT_FOUND');

    // Контроль: оба раза бронь реально создана (не «отказ по-тихому»).
    const rows = await prisma.booking.findMany({
      where: { startsAt: { in: [SLOT_CLIENT, SLOT_STRANGER] } },
    });
    expect(rows.map((r) => r.status)).toEqual(['CONFIRMED', 'CONFIRMED']);
  });

  it('пометку «контакт не найден среди клиентов» получает только админ и только про не-клиента', async () => {
    // DM владельцу — без контакта человека: брони узнаются по номеру.
    const rows = await prisma.booking.findMany({
      where: { startsAt: { in: [SLOT_CLIENT, SLOT_STRANGER] } },
    });
    const card = (at: Date) =>
      `бронь #${rows.find((r) => r.startsAt.getTime() === at.getTime())?.id}`;
    // Эффекты подтверждения идут после ответа — ждём оба DM.
    const confirmedDms = () =>
      adminDms().filter((t) => t.includes('Запись подтверждена'));
    for (let i = 0; i < 50 && confirmedDms().length < 2; i++) {
      await new Promise((r) => setTimeout(r, 100));
    }
    const awaiting = confirmedDms();
    expect(awaiting).toHaveLength(2);
    expect(awaiting.join('\n').toLowerCase()).not.toContain('oracle-');
    const forStranger = awaiting.find((t) => t.includes(card(SLOT_STRANGER)));
    const forClient = awaiting.find((t) => t.includes(card(SLOT_CLIENT)));
    expect(forStranger).toContain(RETURNING_NOT_FOUND_NOTE);
    expect(forClient).toBeDefined();
    expect(forClient).not.toContain(RETURNING_NOT_FOUND_NOTE);
  });
});
