import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { CronLeaderService, LEASE_WINDOW } from '../infra/cron-leader.service';
import { fetchYandexSnapshot } from './yandex-webmaster.client';
import { fetchGoogleSnapshot } from './google-search-console.client';
import { fetchBingSnapshot } from './bing-webmaster.client';
import { describeError, errorSnapshot, type ClientDeps } from './http';
import {
  SNAPSHOT_KEY,
  searchKeys,
  type SearchSnapshot,
  type SearchSource,
  type SourceSnapshot,
} from './search-console.types';

const FETCHERS: Record<
  SearchSource,
  (key: string, deps: ClientDeps) => Promise<SourceSnapshot>
> = {
  yandex: fetchYandexSnapshot,
  google: fetchGoogleSnapshot,
  bing: fetchBingSnapshot,
};

// Раз в сутки: данные поисковиков обновляются не чаще. Снимок — в bookingSetting
// (ключ→значение), без своей таблицы; /stats только читает.
@Injectable()
export class SearchConsoleService {
  private readonly logger = new Logger(SearchConsoleService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cronLeader: CronLeaderService,
  ) {}

  @Cron('40 4 * * *', { name: 'searchConsoleSnapshot' })
  async run(): Promise<void> {
    if (!Object.values(searchKeys()).some(Boolean)) return;
    if (
      !(await this.cronLeader.claimRun(
        'searchConsoleSnapshot',
        LEASE_WINDOW.daily,
      ))
    )
      return;
    await this.refresh();
  }

  /** Тянет источники параллельно и сохраняет снимок; ничего не бросает. */
  async refresh(
    env?: Record<string, string | undefined>,
    deps: ClientDeps = {},
  ): Promise<SearchSnapshot | null> {
    try {
      const keys = searchKeys(env);
      const sources = await Promise.all(
        (Object.keys(FETCHERS) as SearchSource[])
          .filter((s) => keys[s])
          .map(async (s) => {
            try {
              return await FETCHERS[s](keys[s] as string, deps);
            } catch (e) {
              return errorSnapshot(s, describeError(e, [keys[s] as string]));
            }
          }),
      );
      if (sources.length === 0) return null;
      const snapshot: SearchSnapshot = {
        fetchedAt: (deps.now?.() ?? new Date()).toISOString(),
        sources,
      };
      const value = JSON.stringify(snapshot);
      await this.prisma.bookingSetting.upsert({
        where: { key: SNAPSHOT_KEY },
        create: { key: SNAPSHOT_KEY, value },
        update: { value },
      });
      return snapshot;
    } catch (err) {
      this.logger.error('search console snapshot failed', err as Error);
      return null;
    }
  }
}
