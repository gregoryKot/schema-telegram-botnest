import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { CronLeaderService, LEASE_WINDOW } from '../infra/cron-leader.service';
import { CatchupTimer } from '../telegram/telegram.catchup-timer';
import { homeUrls, indexNowKey } from './indexnow.config';
import {
  indexNowLast,
  isRejected,
  submitIndexNow,
  type IndexNowResult,
} from './indexnow.client';

/** Пачка копится минуту: серия правок в админке уходит одним пингом с итоговым текстом. */
export const FLUSH_DELAY_MS = 60_000;
const BOOT_DELAY_MS = 60_000;
const MAX_PENDING = 1_000;

@Injectable()
export class IndexNowService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(IndexNowService.name);
  private readonly pending = new Set<string>();
  private readonly flushTimer = new CatchupTimer();
  private readonly bootTimer = new CatchupTimer();
  /** Подменяется в тестах. */
  submit = submitIndexNow;

  constructor(private readonly cronLeader: CronLeaderService) {}

  /** Деплой: главные обоих сайтов, под арендой — крашлуп не засыпает площадки пингами. */
  onApplicationBootstrap(): void {
    if (!indexNowKey()) return;
    this.bootTimer.arm(() => void this.pingDeploy(), BOOT_DELAY_MS);
  }

  onModuleDestroy(): void {
    this.bootTimer.clear();
    this.flushTimer.clear();
  }

  async pingDeploy(): Promise<void> {
    if (
      !(await this.cronLeader.claimRun('indexNowDeploy', LEASE_WINDOW.hourly))
    )
      return;
    this.notify(homeUrls());
  }

  /** Поставить адреса в очередь; сеть — не раньше чем через FLUSH_DELAY_MS. */
  notify(urls: readonly string[]): void {
    if (!indexNowKey() || urls.length === 0) return;
    for (const u of urls)
      if (this.pending.size < MAX_PENDING) this.pending.add(u);
    if (!this.flushTimer.isArmed())
      this.flushTimer.arm(() => void this.flush(), FLUSH_DELAY_MS);
  }

  async flush(): Promise<IndexNowResult[]> {
    this.flushTimer.clear();
    const key = indexNowKey();
    const urls = [...this.pending];
    this.pending.clear();
    if (!key || urls.length === 0) return [];
    const results = await this.submit(urls, key);
    indexNowLast.at = new Date();
    indexNowLast.results = results;
    const line = results
      .map(
        (r) => `${new URL(r.endpoint).host} ${r.host}: ${r.status ?? r.detail}`,
      )
      .join('; ');
    // warn, не error: error ушёл бы владельцу в DM на каждый пинг; отказ видит проба.
    if (results.some((r) => r.status === null || isRejected(r.status)))
      this.logger.warn(`IndexNow (${urls.length} адр.): ${line}`);
    else this.logger.log(`IndexNow (${urls.length} адр.): ${line}`);
    return results;
  }
}
