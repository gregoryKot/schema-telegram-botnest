import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { CronLeaderService, LEASE_WINDOW } from '../infra/cron-leader.service';

// Решение владельца 2026-12-01: сумма, дата и номер платежа остаются, email и
// комментарий донора стираются через 30 дней после оплаты (неоплаченный — от
// создания). При удалении аккаунта — сразу (src/bot/account.delete.ts).
export const DONATION_PII_RETENTION_DAYS = 30;

export function donationCutoff(now: Date): Date {
  return new Date(now.getTime() - DONATION_PII_RETENTION_DAYS * 86_400_000);
}

@Injectable()
export class DonationRetentionService {
  private readonly logger = new Logger(DonationRetentionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cronLeader: CronLeaderService,
  ) {}

  @Cron('17 4 * * *', { name: 'donationPiiRetention' })
  async run(): Promise<void> {
    if (
      !(await this.cronLeader.claimRun(
        'donationPiiRetention',
        LEASE_WINDOW.daily,
      ))
    )
      return;
    await this.anonymizeOld();
  }

  async anonymizeOld(now = new Date()): Promise<{ anonymized: number }> {
    try {
      const cutoff = donationCutoff(now);
      const { count } = await this.prisma.donation.updateMany({
        where: {
          anonymizedAt: null,
          OR: [
            { paidAt: { lt: cutoff } },
            { paidAt: null, createdAt: { lt: cutoff } },
          ],
        },
        data: { email: null, comment: null, userId: null, anonymizedAt: now },
      });
      if (count > 0) this.logger.log(`ретеншен донатов: обезличено ${count}`);
      return { anonymized: count };
    } catch (err) {
      this.logger.error('donation retention failed', err as Error);
      return { anonymized: 0 };
    }
  }
}
