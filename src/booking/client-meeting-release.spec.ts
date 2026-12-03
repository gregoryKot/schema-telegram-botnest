import { BookingStatus } from '@prisma/client';
import * as crypto from '../utils/crypto';
import { BookingService } from './booking.service';
import { clientKey } from './client-key';
import { findClientMeeting } from './client-meeting-lookup';
import {
  pruneClientMeetings,
  releaseClientMeeting,
} from './client-meeting-release';

// Комната клиента (ClientMeeting) — ПДн: живёт, пока её держит не отменённая
// и не обезличенная бронь. Фейк Prisma в памяти: удаление проверяется чтением.
type Row = {
  cancelToken: string;
  status: BookingStatus;
  clientContact: string;
  anonymizedAt: Date | null;
};
const OLD = new Date('2026-01-01T00:00:00.000Z');
const NOW = new Date('2026-12-03T04:41:00.000Z');

function makeDb(bookings: Row[], rooms: string[]) {
  const meetings = rooms.map((c) => ({
    clientKey: clientKey(c),
    meetingUrl: `https://meet.jit.si/${c}`,
    zoomMeetingId: null,
    createdAt: OLD,
  }));
  const inKeys =
    (w: { clientKey?: { in: string[] } }) => (m: { clientKey: string }) =>
      !w.clientKey || w.clientKey.in.includes(m.clientKey);
  const prisma = {
    booking: {
      findMany: jest.fn(async () =>
        bookings.filter(
          (b) =>
            b.anonymizedAt === null && b.status !== BookingStatus.CANCELLED,
        ),
      ),
      findUnique: jest.fn(
        async ({ where }: { where: { cancelToken: string } }) =>
          bookings.find((b) => b.cancelToken === where.cancelToken) ?? null,
      ),
      updateMany: jest.fn(async ({ where, data }: any) => {
        const hit = bookings.filter(
          (b) =>
            b.cancelToken === where.cancelToken &&
            where.status.in.includes(b.status),
        );
        hit.forEach((b) => Object.assign(b, { status: data.status }));
        return { count: hit.length };
      }),
    },
    clientMeeting: {
      findMany: jest.fn(async ({ where }: any) =>
        meetings
          .filter(inKeys(where))
          .filter((m) => !where.createdAt || m.createdAt < where.createdAt.lt),
      ),
      deleteMany: jest.fn(async ({ where }: any) => {
        const gone = meetings.filter(inKeys(where));
        gone.forEach((m) => meetings.splice(meetings.indexOf(m), 1));
        return { count: gone.length };
      }),
    },
  };
  return { prisma: prisma as never, meetings };
}

const live = (contact: string, tag = contact): Row => ({
  cancelToken: tag,
  status: BookingStatus.CONFIRMED,
  clientContact: contact,
  anonymizedAt: null,
});

describe('отмена брони → комната клиента', () => {
  function service(prisma: never) {
    return new BookingService(
      prisma,
      { onCancelled: jest.fn() } as never,
      {} as never,
      {} as never,
      {} as never,
      { get: () => undefined } as never,
      { claimRun: jest.fn() } as never,
    );
  }

  it('отменил единственную бронь → строки нет, поиск комнаты её не находит', async () => {
    const { prisma, meetings } = makeDb(
      [live('+79990000001', 't1')],
      ['+79990000001'],
    );
    await service(prisma).cancel('t1', false);
    expect(meetings).toHaveLength(0);
    expect(await findClientMeeting(prisma, '+79990000001')).toBeNull();
  });

  it('у клиента есть другая живая бронь → комната остаётся', async () => {
    const { prisma, meetings } = makeDb(
      [live('a@x.ru', 't1'), live('A@X.ru', 't2')],
      ['a@x.ru'],
    );
    await service(prisma).cancel('t1', false);
    expect(meetings).toHaveLength(1);
  });

  it('чужую комнату отмена не трогает', async () => {
    const { prisma, meetings } = makeDb(
      [live('a@x.ru', 't1')],
      ['a@x.ru', 'b@x.ru'],
    );
    expect(await releaseClientMeeting(prisma, 'a@x.ru')).toBe(0);
    await service(prisma).cancel('t1', false);
    expect(meetings.map((m) => m.clientKey)).toEqual([clientKey('b@x.ru')]);
  });
});

describe('pruneClientMeetings — ежедневная чистка после обезличивания', () => {
  it('без живой брони комната удаляется, с живой — остаётся', async () => {
    const bookings = [
      live('kept@x.ru'),
      { ...live('anon@x.ru'), anonymizedAt: NOW },
      { ...live('gone@x.ru'), status: BookingStatus.CANCELLED },
    ];
    const { prisma, meetings } = makeDb(bookings, [
      'kept@x.ru',
      'anon@x.ru',
      'gone@x.ru',
    ]);
    expect(await pruneClientMeetings(prisma, NOW)).toBe(2);
    expect(meetings.map((m) => m.clientKey)).toEqual([clientKey('kept@x.ru')]);
  });

  it('свежая комната (час с создания) не трогается: confirm мог ещё не дописать', async () => {
    const { prisma, meetings } = makeDb([], ['new@x.ru']);
    meetings[0].createdAt = new Date(NOW.getTime() - 60_000);
    expect(await pruneClientMeetings(prisma, NOW)).toBe(0);
    expect(meetings).toHaveLength(1);
  });

  it('нечитаемый контакт живой брони → чистка пропущена целиком', async () => {
    const spy = jest
      .spyOn(crypto, 'tryDecrypt')
      .mockReturnValue({ ok: false, looksCipher: true });
    const { prisma, meetings } = makeDb([live('v1:blob')], ['x@x.ru']);
    expect(await pruneClientMeetings(prisma, NOW)).toBe(0);
    expect(meetings).toHaveLength(1);
    spy.mockRestore();
  });
});
