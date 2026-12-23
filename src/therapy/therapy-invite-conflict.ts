import { PrismaService } from '../prisma/prisma.service';
import { isUniqueViolation } from '../prisma/unique-violation';
import { AlreadyConnectedError } from './therapy-errors';

/**
 * Захват кода упал на уникальности. Форма ошибки зависит от драйвера, поэтому
 * индекс определяет перечитанная связь: активная у другого терапевта
 * (TherapyRelation_active_clientId_key, Т1) — отказ, иначе это второй код того
 * же терапевта (active_pair_key) — «уже подключён» → true.
 */
export async function resolveClaimConflict(
  prisma: PrismaService,
  code: string,
  clientId: bigint,
  e: unknown,
): Promise<boolean> {
  if (!isUniqueViolation(e)) throw e;
  const [other, mine] = await Promise.all([
    prisma.therapyRelation.findFirst({
      where: { clientId, status: 'active', code: { not: code } },
      select: { therapistId: true },
    }),
    prisma.therapyRelation.findUnique({
      where: { code },
      select: { therapistId: true },
    }),
  ]);
  if (other && mine && other.therapistId !== mine.therapistId)
    throw new AlreadyConnectedError();
  return true;
}
