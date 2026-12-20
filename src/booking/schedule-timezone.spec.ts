// Смена пояса расписания: AvailabilityService.setTimezone переписывает все
// правила разом, а админ-календарь и публичные слоты после этого показывают
// одни и те же моменты — и те же, что до переключения.
import { AvailabilityService } from './availability.service';
import { AdminCalendarService } from './admin-calendar.service';
import { SlotService } from './slot.service';
import { calendarOver } from '../test-support/calendar-busy-fakes';

const NOW = new Date('2026-12-12T12:00:00Z'); // суббота, Израиль UTC+2
const RULE = {
  id: 1,
  dayOfWeek: 1,
  startHour: 6,
  startMinute: 0,
  endHour: 9,
  endMinute: 0,
  sessionDuration: 50,
  bufferMin: 10,
  timezone: 'Europe/Moscow',
  isActive: true,
};

function makeDb(rules: any[]) {
  const store = rules.map((r) => ({ ...r }));
  const settings: Record<string, string> = {};
  const prisma: any = {
    $transaction: jest.fn((fn: (tx: any) => Promise<unknown>) => fn(prisma)),
    bookingSetting: {
      findUnique: jest.fn(async ({ where }: any) =>
        settings[where.key] ? { value: settings[where.key] } : null,
      ),
      upsert: jest.fn(async ({ where, update }: any) => {
        settings[where.key] = update.value;
      }),
    },
    availabilityRule: {
      findMany: jest.fn(async ({ where }: any = {}) =>
        store
          .filter((r) => !where?.isActive || r.isActive)
          .map((r) => ({ ...r })),
      ),
      findFirst: jest.fn(async () => store[0] ?? null),
      update: jest.fn(async ({ where, data }: any) =>
        Object.assign(
          store.find((r) => r.id === where.id),
          data,
        ),
      ),
      create: jest.fn(async ({ data }: any) => {
        const row = { id: store.length + 1, ...data };
        store.push(row);
        return row;
      }),
    },
    slotOverride: { findMany: jest.fn(async () => []) },
    booking: { findMany: jest.fn(async () => []) },
  };
  const config = { get: () => undefined } as any;
  const busy: any = { enabled: false, getBusyTimes: jest.fn(async () => []) };
  return {
    store,
    settings,
    availability: new AvailabilityService(prisma),
    admin: new AdminCalendarService(
      prisma,
      { listBetween: jest.fn(async () => []) } as any,
      calendarOver(busy),
      config,
    ),
    slots: new SlotService(prisma, busy, config),
  };
}

async function freeAdminCells(db: ReturnType<typeof makeDb>) {
  const cal = await db.admin.getCalendar('2026-12-14', '2026-12-14');
  return cal.days.flatMap((d) =>
    d.cells.filter((c) => c.state === 'free').map((c) => c.startsAt),
  );
}

async function publicSlots(db: ReturnType<typeof makeDb>) {
  const slots = await db.slots.getSlots(
    new Date('2026-12-13T00:00:00Z'),
    new Date('2026-12-16T00:00:00Z'),
  );
  return slots.map((s) => s.startsAt.toISOString());
}

describe('AvailabilityService.setTimezone', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });
  afterEach(() => jest.useRealTimers());

  it('переводит правила и сохраняет пояс: 06:00 МСК → 05:00 по Израилю', async () => {
    const db = makeDb([
      RULE,
      { ...RULE, id: 2, isActive: false, dayOfWeek: 3 },
    ]);
    const res = await db.availability.setTimezone('Asia/Jerusalem', NOW);
    expect(res.timezone).toBe('Asia/Jerusalem');
    expect(db.settings.schedule_timezone).toBe('Asia/Jerusalem');
    expect(
      db.store.map((r) => [
        r.dayOfWeek,
        r.startHour,
        r.endHour,
        r.timezone,
        r.isActive,
      ]),
    ).toEqual([
      [1, 5, 8, 'Asia/Jerusalem', true],
      [3, 5, 8, 'Asia/Jerusalem', false],
    ]);
    expect(await db.availability.getTimezone()).toBe('Asia/Jerusalem');
  });

  it('окно через полночь — второе правило с теми же сессией, буфером и статусом', async () => {
    const db = makeDb([
      { ...RULE, startHour: 0, startMinute: 30, endHour: 2, bufferMin: 5 },
    ]);
    await db.availability.setTimezone('Asia/Jerusalem', NOW);
    expect(db.store).toHaveLength(2);
    expect(db.store[1]).toMatchObject({
      dayOfWeek: 1,
      startHour: 0,
      endHour: 1,
      sessionDuration: 50,
      bufferMin: 5,
      isActive: true,
      timezone: 'Asia/Jerusalem',
    });
  });

  it('новое правило создаётся в поясе расписания', async () => {
    const db = makeDb([]);
    await db.availability.setTimezone('Asia/Jerusalem', NOW);
    const rule = await db.availability.create({
      dayOfWeek: 2,
      startHour: 10,
      endHour: 12,
    });
    expect(rule.timezone).toBe('Asia/Jerusalem');
  });

  it('сохранил пояс → админка и публичные слоты совпадают и не сдвинулись', async () => {
    const db = makeDb([RULE]);
    const before = await publicSlots(db);
    expect(before.length).toBeGreaterThan(0);

    await db.availability.setTimezone('Asia/Jerusalem', NOW);
    const cal = await db.admin.getCalendar('2026-12-14', '2026-12-14');
    expect(cal.timezone).toBe('Asia/Jerusalem');
    expect(await publicSlots(db)).toEqual(before);
    expect(await freeAdminCells(db)).toEqual(before);
  });
});
