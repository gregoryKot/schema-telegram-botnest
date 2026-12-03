import { createHash } from 'crypto';
import { ThrottlerException } from '@nestjs/throttler';
import { PostgresThrottleStorage } from '../api/postgres-throttle-storage';
import { throttleErrorMessage } from '../api/throttle-error-message';
import { resolveTracker, type TrackerRequest } from '../api/throttler-identity';
import { trackerSecrets } from '../api/throttler-tracker-secrets';
import type { PrismaService } from '../prisma/prisma.service';

// Бесплатное знакомство занимает слот без оплаты: с одного бакета (подпись
// или IP, правило №5) — не больше 3 СОЗДАННЫХ броней в сутки. Отказ сервиса
// (слот занят, валидация) попытку возвращает; от перебора держит общий
// @PersistentThrottle ручки (6 в час).
export const INTRO_BOOK_LIMIT = 3;
export const INTRO_BOOK_TTL_MS = 24 * 3_600_000;

/**
 * Резерв до брони атомарным счётчиком Postgres (параллельные запросы не
 * проскочат лимит), возврат резерва — если бронь не создалась. Гонка возврата
 * с параллельным блоком или новым окном обхода не даёт — принято сознательно.
 */
export class IntroBookQuota {
  private readonly storage: PostgresThrottleStorage;

  constructor(private readonly prisma: PrismaService) {
    this.storage = new PostgresThrottleStorage(prisma);
  }

  async run<T>(req: TrackerRequest, book: () => Promise<T>): Promise<T> {
    const key = introQuotaKey(resolveTracker(req, trackerSecrets()));
    const rec = await this.storage.increment(
      key,
      INTRO_BOOK_TTL_MS,
      INTRO_BOOK_LIMIT,
      INTRO_BOOK_TTL_MS,
    );
    if (rec.isBlocked) throw new ThrottlerException(throttleErrorMessage(rec));
    try {
      return await book();
    } catch (err) {
      await this.prisma.throttleHit.updateMany({
        where: { key, hits: { gt: 0 }, blockedUntil: null },
        data: { hits: { decrement: 1 } },
      });
      throw err;
    }
  }
}

export function introQuotaKey(tracker: string): string {
  const digest = createHash('sha256').update(tracker).digest('hex');
  return `intro-book:${digest.slice(0, 32)}`;
}
