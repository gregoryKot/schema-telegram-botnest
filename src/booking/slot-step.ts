import type { PrismaService } from '../prisma/prisma.service';

// Шаг начала слотов (как start time increments): одна настройка на всё
// расписание в BookingSetting. Нет записи — прежняя сетка правила
// (sessionDuration+bufferMin), чтобы ничего не сдвинулось до выбора владельца.
export const SLOT_STEP_KEY = 'slot_step_min';
export const SLOT_STEP_OPTIONS = [15, 30, 60] as const;
/** Что показывает админка, пока настройки нет (прод-правило 50+10 = 60). */
export const DEFAULT_SLOT_STEP_MIN = 60;

type Reader = Pick<PrismaService, 'bookingSetting'>;
type RuleReader = Pick<PrismaService, 'bookingSetting' | 'availabilityRule'>;

/** Явно выбранный шаг или null — сетка по длительности+перерыву правила. */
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

export interface StepRule {
  sessionDuration: number;
  bufferMin: number;
}

/** Шаг сетки правила в минутах. */
export function ruleStepMin(rule: StepRule, stepMin: number | null): number {
  return stepMin ?? rule.sessionDuration + rule.bufferMin;
}

/** Перерыв вокруг брони, который сетка уже не гарантирует: при явном шаге
 *  слот обязан отстоять от брони на bufferMin; на прежней сетке — 0 (как было). */
export function bufferPadMin(rule: StepRule, stepMin: number | null): number {
  return stepMin == null ? 0 : rule.bufferMin;
}

/** Перерыв при записи (409): у правил этой длительности — наибольший, без явного шага 0. */
export async function bookingPadMin(
  prisma: RuleReader,
  durationMin: number,
): Promise<number> {
  const stepMin = await resolveSlotStep(prisma);
  if (stepMin == null) return 0;
  const rules = await prisma.availabilityRule.findMany({
    where: { isActive: true, sessionDuration: durationMin },
  });
  return Math.max(0, ...rules.map((r) => bufferPadMin(r, stepMin)));
}
