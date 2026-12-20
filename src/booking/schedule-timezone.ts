import type { PrismaService } from '../prisma/prisma.service';

// Пояс расписания — один на все AvailabilityRule. Хранится в BookingSetting,
// чтобы выбор жил и без правил; правила несут его копию в rule.timezone
// (по ней считают публичные слоты), смена пояса переписывает их разом.
export const SCHEDULE_TZ_KEY = 'schedule_timezone';
export const DEFAULT_SCHEDULE_TZ = 'Europe/Moscow';

type Reader = Pick<PrismaService, 'bookingSetting' | 'availabilityRule'>;

/** Настройка → пояс первого правила (до появления настройки) → Москва. */
export async function resolveScheduleTimezone(prisma: Reader): Promise<string> {
  const row = await prisma.bookingSetting.findUnique({
    where: { key: SCHEDULE_TZ_KEY },
  });
  if (row?.value) return row.value;
  const rule = await prisma.availabilityRule.findFirst({
    orderBy: { id: 'asc' },
  });
  return rule?.timezone ?? DEFAULT_SCHEDULE_TZ;
}
