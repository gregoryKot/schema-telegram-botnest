// assertSlotFree при явном шаге: перерыв правила учитывается и при записи
// (409), иначе /slots скрывает слот, а прямой POST его пропускает.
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

describe('assertSlotFree — шаг и перерыв', () => {
  it('шаг 30: запись на 09:30 МСК пересекается с бронью — 409', async () => {
    await expect(
      assertSlotFree(makeTx('30', 10), at('2026-07-13T06:30:00Z'), 50),
    ).rejects.toThrow(ConflictException);
  });

  it('шаг 30, перерыв 10: запись на 10:00 МСК (ровно после брони+перерыва) проходит', async () => {
    await expect(
      assertSlotFree(makeTx('30', 10), at('2026-07-13T07:00:00Z'), 50),
    ).resolves.toBeUndefined();
  });

  it('шаг 30, перерыв 15: запись на 10:00 МСК — 409 (09:50+15 > 10:00)', async () => {
    await expect(
      assertSlotFree(makeTx('30', 15), at('2026-07-13T07:00:00Z'), 50),
    ).rejects.toThrow(ConflictException);
  });

  it('без настройки: запись впритык к концу брони (09:50) проходит, как раньше', async () => {
    await expect(
      assertSlotFree(makeTx(null, 15), at('2026-07-13T06:50:00Z'), 50),
    ).resolves.toBeUndefined();
  });

  it('перерыв до брони: верхняя граница выборки сдвинута на перерыв', async () => {
    const tx = makeTx('30', 10, []);
    await assertSlotFree(tx, at('2026-07-13T04:00:00Z'), 50);
    const lt = tx.booking.findMany.mock.calls[0][0].where.startsAt.lt;
    expect(lt.toISOString()).toBe('2026-07-13T05:00:00.000Z');
  });
});
