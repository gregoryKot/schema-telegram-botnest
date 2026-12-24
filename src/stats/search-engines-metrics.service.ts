import { Injectable } from '@nestjs/common';
import { selfCheckState } from '../infra/self-check/state';
import { PrismaService } from '../prisma/prisma.service';
import {
  SEARCH_PROBE_IDS,
  SNAPSHOT_KEY,
  SOURCE_ENV,
  searchKeys,
  type AdminSearchEngines,
  type SearchSnapshot,
  type SearchSource,
} from '../search-console/search-console.types';
import { formatSearchEngines } from '../bot/search-engines-metrics.format';

/** Битый или чужой JSON — как будто снимка нет. */
export function parseSnapshot(
  raw: string | null | undefined,
): SearchSnapshot | null {
  if (!raw) return null;
  try {
    const j = JSON.parse(raw) as Partial<SearchSnapshot> | null;
    return j && typeof j.fetchedAt === 'string' && Array.isArray(j.sources)
      ? (j as SearchSnapshot)
      : null;
  } catch {
    return null;
  }
}

const PROBE_IDS: readonly string[] = SEARCH_PROBE_IDS;

// «Поисковики» для /stats и админки сайта: снимок кладёт src/search-console,
// здесь только чтение.
@Injectable()
export class SearchEnginesMetricsService {
  constructor(private readonly prisma: PrismaService) {}

  async data(): Promise<AdminSearchEngines> {
    const row = await this.prisma.bookingSetting.findUnique({
      where: { key: SNAPSHOT_KEY },
    });
    const keys = searchKeys();
    const missingKeys = (Object.keys(keys) as SearchSource[])
      .filter((s) => !keys[s])
      .map((s) => SOURCE_ENV[s]);
    const checks = selfCheckState.get();
    const probes = checks.results
      .filter((r) => PROBE_IDS.includes(r.id))
      .map(({ id, title, ok, detail }) => ({ id, title, ok, detail }));
    return {
      snapshot: parseSnapshot(row?.value),
      missingKeys,
      probes,
      probesRanAt: checks.ranAt,
    };
  }

  async render(): Promise<string> {
    const { snapshot, missingKeys } = await this.data();
    return formatSearchEngines(snapshot, missingKeys);
  }
}
