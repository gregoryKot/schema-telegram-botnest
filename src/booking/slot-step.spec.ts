// Шаг начала слотов: настройка читается строго (мусор = нет настройки), а
// перерыв вокруг брони вводится только при явном шаге.
import {
  SLOT_STEP_KEY,
  bookingPadMin,
  bufferPadMin,
  resolveSlotStep,
  saveSlotStep,
} from './slot-step';
import { expandRuleForDay, type ExpandableRule } from './rule-expand';

function prismaWith(value: string | null, rules: any[] = []) {
  return {
    bookingSetting: {
      findUnique: jest.fn(async () => (value == null ? null : { value })),
      upsert: jest.fn(async () => undefined),
    },
    availabilityRule: { findMany: jest.fn(async () => rules) },
  } as any;
}

describe('resolveSlotStep', () => {
  it.each([
    [null, null],
    ['30', 30],
    ['15', 15],
    ['45', null],
    ['abc', null],
  ])('значение %p → %p', async (stored, expected) => {
    await expect(resolveSlotStep(prismaWith(stored))).resolves.toBe(expected);
  });

  it('saveSlotStep пишет строку по ключу (upsert)', async () => {
    const prisma = prismaWith(null);
    await saveSlotStep(prisma, 30);
    expect(prisma.bookingSetting.upsert).toHaveBeenCalledWith({
      where: { key: SLOT_STEP_KEY },
      create: { key: SLOT_STEP_KEY, value: '30' },
      update: { value: '30' },
    });
  });
});

describe('bufferPadMin', () => {
  const rule = { sessionDuration: 50, bufferMin: 10 };
  it('без явного шага — 0, с шагом — bufferMin правила', () => {
    expect(bufferPadMin(rule, null)).toBe(0);
    expect(bufferPadMin(rule, 30)).toBe(10);
  });
});

describe('bookingPadMin', () => {
  it('без настройки — 0, правила не читаются', async () => {
    const prisma = prismaWith(null);
    await expect(bookingPadMin(prisma, 50)).resolves.toBe(0);
    expect(prisma.availabilityRule.findMany).not.toHaveBeenCalled();
  });

  it('с шагом — наибольший bufferMin правил этой длительности', async () => {
    const prisma = prismaWith('30', [
      { sessionDuration: 50, bufferMin: 10 },
      { sessionDuration: 50, bufferMin: 15 },
    ]);
    await expect(bookingPadMin(prisma, 50)).resolves.toBe(15);
    expect(prisma.availabilityRule.findMany).toHaveBeenCalledWith({
      where: { isActive: true, sessionDuration: 50 },
    });
  });

  it('с шагом, но правил такой длительности нет — 0', async () => {
    await expect(bookingPadMin(prismaWith('30', []), 15)).resolves.toBe(0);
  });
});

describe('expandRuleForDay с шагом', () => {
  const RULE: ExpandableRule = {
    startHour: 10,
    startMinute: 0,
    endHour: 19,
    endMinute: 0,
    sessionDuration: 50,
    bufferMin: 10,
    timezone: 'Europe/Moscow',
  };
  const msk = (slots: { startsAt: Date }[]) =>
    slots.map((s) => s.startsAt.toISOString().slice(11, 16));

  it('без шага — почасовая сетка 10:00…18:00 МСК (как раньше)', () => {
    // 10:00 МСК = 07:00Z.
    expect(msk(expandRuleForDay(RULE, '2026-07-13'))).toEqual([
      '07:00',
      '08:00',
      '09:00',
      '10:00',
      '11:00',
      '12:00',
      '13:00',
      '14:00',
      '15:00',
    ]);
  });

  it('шаг 30 — старты каждые 30 мин, последний 18:00; 18:30 не входит (18:30+50 > 19:00)', () => {
    const got = msk(expandRuleForDay(RULE, '2026-07-13', 30));
    expect(got[0]).toBe('07:00');
    expect(got[1]).toBe('07:30');
    expect(got).toHaveLength(17);
    expect(got[got.length - 1]).toBe('15:00'); // 18:00 МСК
    expect(got).not.toContain('15:30');
  });
});
