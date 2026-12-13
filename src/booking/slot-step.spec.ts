// Шаг начала слотов: настройка читается строго (мусор = нет настройки), а
// шаг по умолчанию — 60 минут.
import {
  SLOT_STEP_KEY,
  effectiveStepMin,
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

describe('effectiveStepMin', () => {
  it('без выбора — 60, выбранный — как есть', () => {
    expect(effectiveStepMin(null)).toBe(60);
    expect(effectiveStepMin(15)).toBe(15);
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
