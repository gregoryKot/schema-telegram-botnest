// assertSlotFree: перерыва после брони клиента нет и при записи — как в /slots.
import { ConflictException } from '@nestjs/common';
import { assertSlotFree } from './booking.availability';

// Бронь 09:00–09:50 МСК = 06:00Z, 50 мин.
const EXISTING = {
  startsAt: new Date('2026-07-13T06:00:00Z'),
  durationMin: 50,
};

function makeTx(step: string | null, bufferMin: number, existing = [EXISTING]) {
  return {
    bookingSetting: {
      findUnique: jest.fn(async () => (step ? { value: step } : null)),
    },
    availabilityRule: {
      findMany: jest.fn(async () => [{ sessionDuration: 50, bufferMin }]),
    },
    booking: { findMany: jest.fn(async () => existing) },
  } as any;
}

const at = (iso: string) => new Date(iso);

describe('assertSlotFree — без перерыва после клиента', () => {
  it('шаг 30: запись на 09:30 МСК пересекается с бронью — 409', async () => {
    await expect(
      assertSlotFree(makeTx('30', 10), at('2026-07-13T06:30:00Z'), 50),
    ).rejects.toThrow(ConflictException);
  });

  it.each([
    ['15', '2026-07-13T06:50:00Z'],
    ['30', '2026-07-13T07:00:00Z'],
    [null, '2026-07-13T06:50:00Z'],
  ])('шаг %s: запись сразу после брони (%s) проходит', async (step, iso) => {
    await expect(
      assertSlotFree(makeTx(step, 15), at(iso), 50),
    ).resolves.toBeUndefined();
  });

  it('верхняя граница выборки — конец новой брони, без перерыва', async () => {
    const tx = makeTx('30', 10, []);
    await assertSlotFree(tx, at('2026-07-13T04:00:00Z'), 50);
    const lt = tx.booking.findMany.mock.calls[0][0].where.startsAt.lt;
    expect(lt.toISOString()).toBe('2026-07-13T04:50:00.000Z');
  });
});
