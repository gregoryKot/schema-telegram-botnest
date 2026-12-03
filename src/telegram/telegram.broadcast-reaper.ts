// Рестарт посреди прогона (он в памяти процесса) оставлял BroadcastRun в running
// навсегда; крон помечает такие interrupted. Без leader-election (cron-leader-baseline.json — exempt):
// условный updateMany идемпотентен, наружу ничего не уходит.
import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { BROADCAST_BUDGET_MS } from './telegram.broadcast';

/** Живой прогон пишет курсор после каждого адресата; дольше бюджета 429 он не молчит. */
export const BROADCAST_STALE_MS = BROADCAST_BUDGET_MS + 5 * 60_000;

/** Пометить прервавшимися прогоны, молчащие дольше окна; вернуть их число. */
export async function reapStaleBroadcasts(
  prisma: Pick<PrismaService, 'broadcastRun'>,
  now: Date,
): Promise<number> {
  const r = await prisma.broadcastRun.updateMany({
    where: {
      status: 'running',
      updatedAt: { lt: new Date(now.getTime() - BROADCAST_STALE_MS) },
    },
    data: { status: 'interrupted', finishedAt: now },
  });
  return r.count;
}

@Injectable()
export class BroadcastReaperService {
  private readonly logger = new Logger(BroadcastReaperService.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron('*/5 * * * *')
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
