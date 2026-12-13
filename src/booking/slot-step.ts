import type { PrismaService } from '../prisma/prisma.service';

// Шаг начала слотов (как start time increments): одна настройка на всё
// расписание в BookingSetting. Нет записи — почасовая сетка. Перерыва после
// брони клиента нет (решение владельца); зазор после личных событий — slot-gap.ts.
export const SLOT_STEP_KEY = 'slot_step_min';
export const SLOT_STEP_OPTIONS = [15, 30, 60] as const;
/** Шаг, пока настройка не выбрана (и в админке, и в выдаче слотов). */
export const DEFAULT_SLOT_STEP_MIN = 60;

type Reader = Pick<PrismaService, 'bookingSetting'>;

/** Явно выбранный шаг или null — сетка по DEFAULT_SLOT_STEP_MIN. */
export async function resolveSlotStep(prisma: Reader): Promise<number | null> {
  const row = await prisma.bookingSetting.findUnique({
    where: { key: SLOT_STEP_KEY },
  });
  const n = Number(row?.value);
  return (SLOT_STEP_OPTIONS as readonly number[]).includes(n) ? n : null;
}

export async function saveSlotStep(prisma: Reader, stepMin: number) {
  const value = String(stepMin);
  await prisma.bookingSetting.upsert({
    where: { key: SLOT_STEP_KEY },
    create: { key: SLOT_STEP_KEY, value },
    update: { value },
  });
}

/** Шаг сетки в минутах: выбранный или по умолчанию. */
export function effectiveStepMin(stepMin: number | null): number {
  return stepMin ?? DEFAULT_SLOT_STEP_MIN;
}
