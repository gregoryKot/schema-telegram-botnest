import { Injectable, Logger } from '@nestjs/common';
import { telegramIdFor } from '../auth/telegram-identity';
import { PrismaService } from '../prisma/prisma.service';

// Б5 #1973: вошедший видит и отменяет свою подписку без ссылки из письма.
// Отмена = статус cancelled: списания инициирует наш cron, у провайдера будущих нет.
@Injectable()
export class SubscriptionMineService {
  private readonly logger = new Logger('SubscriptionService');
  constructor(private readonly prisma: PrismaService) {}

  private async mineWhere(userId: bigint) {
    const tg = await telegramIdFor(this.prisma, userId);
    return {
      status: { in: ['active', 'past_due'] as ('active' | 'past_due')[] },
      OR: [
        { userId },
        { telegramId: { in: tg !== null ? [userId, tg] : [userId] } },
      ],
    };
  }

  async findMine(userId: bigint) {
    const sub = await this.prisma.subscription.findFirst({
      where: await this.mineWhere(userId),
      orderBy: { createdAt: 'desc' },
    });
    return {
      subscription: sub
        ? {
            status: sub.status,
            period: sub.period,
            amount: sub.amount,
            nextChargeAt: sub.nextChargeAt?.toISOString() ?? null,
          }
        : null,
    };
  }

  /** Идемпотентна; чужую подписку не тронет. */
  async cancelMine(userId: bigint) {
    const where = await this.mineWhere(userId);
    const done = await this.prisma.subscription.updateMany({
      where: { ...where, status: { in: ['active', 'past_due'] } },
      data: { status: 'cancelled', nextChargeAt: null },
    });
    if (done.count > 0)
      this.logger.log(`Subscription cancelled by owner (${done.count})`);
    return { ok: true };
  }
}
