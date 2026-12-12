import { BadRequestException, ConflictException } from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ruleOffersSlot } from './rule-slot-match';
import { overlapsInterval, overrideInterval } from './slot-filters';
import { slotsBusyWindow } from './slot-range';
import { bookingPadMin, resolveSlotStep } from './slot-step';

// Доступность слота: сетка AvailabilityRule + SlotOverride (≤180 мин — запас скана BLOCK).
const MAX_OVERRIDE_MIN = 180;

// Слот — слот сетки правила либо ровно OPEN-оверрайд; BLOCK отклоняет всегда.
// Нет активных правил = слотов нет; за горизонтом выдачи — тот же отказ.
export async function assertWithinAvailability(
  prisma: PrismaService,
  startsAt: Date,
  durationMin: number,
  now: number = Date.now(),
) {
  if (!Number.isInteger(durationMin) || durationMin < 15 || durationMin > 180) {
    throw new BadRequestException('Invalid duration');
  }
  if (startsAt >= slotsBusyWindow(now).to) {
    throw new BadRequestException('OUTSIDE_AVAILABILITY');
  }
  const endsAt = new Date(startsAt.getTime() + durationMin * 60_000);
  const scanFrom = new Date(startsAt.getTime() - MAX_OVERRIDE_MIN * 60_000);
  const overrides = await prisma.slotOverride.findMany({
    where: { startsAt: { gte: scanFrom, lt: endsAt } },
  });
  const blocked = overrides.some(
    (o) =>
      o.kind === 'BLOCK' &&
      overlapsInterval(startsAt, endsAt, [overrideInterval(o)]),
  );
  if (blocked) throw new BadRequestException('SLOT_BLOCKED');

  const rules = await prisma.availabilityRule.findMany({
    where: { isActive: true },
  });
  const step = await resolveSlotStep(prisma);
  if (rules.some((r) => ruleOffersSlot(r, startsAt, durationMin, step))) return;

  const open = overrides.find(
    (o) => o.kind === 'OPEN' && o.startsAt.getTime() === startsAt.getTime(),
  );
  if (open && durationMin === open.durationMin) return;
  throw new BadRequestException('OUTSIDE_AVAILABILITY');
}

// Пересечение с HELD/CONFIRMED (+перерыв при явном шаге, как в /slots): Prisma
// не сложит startsAt+durationMin в фильтре — сужаем по startsAt, конец считаем в JS.
export async function assertSlotFree(
  tx: Prisma.TransactionClient | PrismaService,
  startsAt: Date,
  durationMin: number,
) {
  const padMs = (await bookingPadMin(tx, durationMin)) * 60_000;
  const endsAt = new Date(startsAt.getTime() + durationMin * 60_000 + padMs);
  // Нижняя граница скана 24ч: без неё брались все CONFIRMED от начала времён.
  const scanFrom = new Date(startsAt.getTime() - 24 * 60 * 60_000);
  const candidates = await tx.booking.findMany({
    where: {
      status: { in: [BookingStatus.HELD, BookingStatus.CONFIRMED] },
      startsAt: { gte: scanFrom, lt: endsAt },
    },
  });
  for (const c of candidates) {
    const cEnd = c.startsAt.getTime() + c.durationMin * 60_000 + padMs;
    if (cEnd > startsAt.getTime())
      throw new ConflictException('Slot already taken');
  }
}
