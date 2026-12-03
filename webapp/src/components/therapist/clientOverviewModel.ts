// Чистые вычисления вкладки «Обзор»: группировка схем по доменам, превью дневника.
// Цвета не здесь — только hue (lib/tone.ts) и тип записи.
import { SCHEMA_DOMAINS } from '../../schemaTherapyData';
import type { GuideTermRef } from './guide/guideTermContext';
import { diaryTitle } from './diaryTitle';
import { DOMAIN_HUE } from '../../lib/tone';

export interface TermGroup {
  id: string;
  name: string;
  hue: number;
  items: { id: string; name: string }[];
}

/** Активные схемы, сгруппированные по доменам (порядок доменов — как в справочнике; пустые домены опущены). */
export function groupSchemasByDomain(activeIds: readonly string[]): TermGroup[] {
  const tiles: TermGroup[] = [];
  for (const d of SCHEMA_DOMAINS) {
    const items = d.schemas.filter((s) => activeIds.includes(s.id)).map((s) => ({ id: s.id, name: s.name }));
    if (items.length > 0) tiles.push({ id: d.id, name: d.domain, hue: DOMAIN_HUE[d.id], items });
  }
  return tiles;
}

export interface DiaryEntryLike {
  type: 'schema' | 'mode' | 'gratitude';
  date: string;
  schemaIds?: string[];
  modeId?: string;
  excerpt: string;
}

export interface DiaryPreviewRow {
  /** Тип записи — знак строки (noteLook). */
  type: DiaryEntryLike['type'];
  typeLabel: string | null;
  title: string;
  /** Запись справочника за заголовком: схема или режим записи. */
  term?: GuideTermRef;
  excerpt: string;
  date: string;
}

/** Последние записи клиента для строк превью: у благодарности тип и есть заголовок — без подписи. */
export function diaryPreview(entries: readonly DiaryEntryLike[], limit = 5): DiaryPreviewRow[] {
  return entries.slice(0, limit).map((e) => {
    const { title, typeLabel, term } = diaryTitle(e);
    return { type: e.type, typeLabel: e.type === 'gratitude' ? null : typeLabel, title, term, excerpt: e.excerpt, date: e.date };
  });
}
