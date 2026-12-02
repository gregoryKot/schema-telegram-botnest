// Рассылка идёт в памяти процесса (telegram.broadcast-runner.ts): рестарт
// посреди прогона оставлял BroadcastRun в running навсегда. Крон помечает такие
// прогоны interrupted. Без leader-election (cron-leader-baseline.json — exempt):
// условный updateMany идемпотентен, наружу ничего не уходит.
import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

/** Дольше рассылка не идёт: 50 мс на адресата — это 400 тыс. человек. */
export const BROADCAST_STALE_MS = 6 * 3_600_000;

/** Пометить прервавшимися прогоны, начатые раньше окна; вернуть их число. */
export async function reapStaleBroadcasts(
  prisma: Pick<PrismaService, 'broadcastRun'>,
  now: Date,
): Promise<number> {
  const r = await prisma.broadcastRun.updateMany({
    where: {
      status: 'running',
      startedAt: { lt: new Date(now.getTime() - BROADCAST_STALE_MS) },
    },
    data: { status: 'interrupted', finishedAt: now },
  });
  return r.count;
}

@Injectable()
export class BroadcastReaperService {
  private readonly logger = new Logger(BroadcastReaperService.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron('17 * * * *')
  async reap(): Promise<void> {
    try {
      const n = await reapStaleBroadcasts(this.prisma, new Date());
      if (n)
        this.logger.warn(`broadcast: ${n} прогон(ов) помечено interrupted`);
    } catch (err) {
      this.logger.error('broadcast reaper failed', err);
    }
  }
}
