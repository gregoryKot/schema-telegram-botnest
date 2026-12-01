// «Выйти со всех устройств»: отдельным файлом — refresh-logout.ts в храповике размера.
import type { PrismaService } from '../prisma/prisma.service';

/**
 * «Выйти со всех устройств»: сессии гаснут все, включая текущую (куки
 * стираются), поэтому и пуш-подписки снимаются все — иначе напоминания идут
 * на потерянный телефон. Одна транзакция: не бывает «вышел, а пуши живы».
 */
export async function revokeAllSessionsAndPush(
  prisma: PrismaService,
  userId: bigint,
): Promise<void> {
  await prisma.$transaction([
    prisma.webSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
    prisma.pushSubscription.deleteMany({ where: { userId } }),
  ]);
}
