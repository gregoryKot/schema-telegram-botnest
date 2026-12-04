import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  SNAPSHOT_KEY,
  SOURCE_ENV,
  searchKeys,
  type SearchSnapshot,
  type SearchSource,
} from '../search-console/search-console.types';
import { formatSearchEngines } from './search-engines-metrics.format';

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

// Блок «Поисковики»: снимок кладёт src/search-console, здесь только чтение.
@Injectable()
export class SearchEnginesMetricsService {
  constructor(private readonly prisma: PrismaService) {}

  async render(): Promise<string> {
    const row = await this.prisma.bookingSetting.findUnique({
      where: { key: SNAPSHOT_KEY },
    });
    const keys = searchKeys();
    const missing = (Object.keys(keys) as SearchSource[])
      .filter((s) => !keys[s])
      .map((s) => SOURCE_ENV[s]);
    return formatSearchEngines(parseSnapshot(row?.value), missing);
  }
}
