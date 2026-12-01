import { PrismaService } from '../prisma/prisma.service';

/**
 * Удаление аккаунта: живая подписка отменяется (cron списывает сам — cancelled его
 * останавливает), у любой стирается контакт; платежи остаются без контакта.
 */
export function anonymizeSubscriptions(
  prisma: PrismaService,
  uid: bigint,
  telegramIds: bigint[],
) {
  const owner = [{ userId: uid }, { telegramId: { in: telegramIds } }];
  return [
    prisma.subscription.updateMany({
      where: { status: { in: ['pending', 'active', 'past_due'] }, OR: owner },
      data: {
        status: 'cancelled',
        nextChargeAt: null,
        email: null,
        telegramId: null,
        userId: null,
      },
    }),
    prisma.subscription.updateMany({
      where: { status: 'cancelled', OR: owner },
      data: { email: null, telegramId: null, userId: null },
    }),
  ];
}
