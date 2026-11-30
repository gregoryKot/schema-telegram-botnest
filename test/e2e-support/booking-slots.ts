// Слоты для e2e записи на живом Postgres (аудит 2026-11, Б5): POST /booking/book
// принимает только слот из расписания и не дальше SLOTS_HORIZON_DAYS (92) вперёд —
// «нет правил = можно всё» и слоты в 2091 году больше не проходят. Спеки берут
// момент через `slotAt` (день от сегодняшнего UTC-дня, внутри горизонта) и
// открывают его разовым OPEN-оверрайдом (`openSlot`) — правила расписания общей
// БД не трогаем. Дни в разных спеках разные (колонка startsAt в оверрайде
// уникальна, по ней же спек чистит за собой через `closeSlots`).
import { PrismaService } from '../../src/prisma/prisma.service';

const DAY_MS = 86_400_000;

/** `daysAhead` суток от сегодняшней полуночи UTC, плюс час:минута (UTC). */
export function slotAt(daysAhead: number, hour: number, minute = 0): Date {
  const today = Math.floor(Date.now() / DAY_MS) * DAY_MS;
  return new Date(today + daysAhead * DAY_MS + (hour * 60 + minute) * 60_000);
}

/** Календарный день `YYYY-MM-DD` (UTC) через `daysAhead` суток — для спеков с правилом расписания. */
export function slotDay(daysAhead: number): string {
  return slotAt(daysAhead, 0).toISOString().slice(0, 10);
}

/** Разово открыть слот [startsAt, +durationMin) для записи. */
export async function openSlot(
  prisma: PrismaService,
  startsAt: Date,
  durationMin: number,
): Promise<void> {
  await prisma.slotOverride.upsert({
    where: { startsAt },
    create: { kind: 'OPEN', startsAt, durationMin },
    update: { kind: 'OPEN', durationMin },
  });
}

export async function closeSlots(
  prisma: PrismaService,
  startsAts: Date[],
): Promise<void> {
  await prisma.slotOverride.deleteMany({
    where: { startsAt: { in: startsAts } },
  });
}

/** Суточный лимит бесплатной брони (троттлер `intro`) копится в ThrottleHit между прогонами. */
export async function resetBookingThrottle(
  prisma: PrismaService,
): Promise<void> {
  await prisma.throttleHit.deleteMany({});
}
